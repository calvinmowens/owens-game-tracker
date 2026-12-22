---------------------------- MODULE LiveScoreCells ----------------------------
(***************************************************************************
 * Concurrent live scoring on one scores document.
 *
 * Each Next step is one committed mutation. Convex OCC retries a mutation
 * that raced on the same scores row, so committed mutations are sequential
 * and each re-reads the latest document (ctx.db.get / localApi load).
 *
 * Code this spec is a step-for-step model of:
 *   convex/scores.ts          setComponentScore, setInstantVictory, setPlayers
 *   src/data/localStore.ts    setScoreComponent, setScoreInstantVictory,
 *                             setScorePlayers
 *   convex/winners.ts         computeWinnerIds
 *   src/lib/scoring.ts        computeWinners  (same rules, highest in this bound)
 *
 * Property (CellMatchesLastWrite): a setComponentScore on one
 * (playerId, component) does not drop another cell's last committed value
 * for any player still on the roster.
 *
 * Harm: during a live game, a cell the other device (or the other field)
 * just saved silently reverts to 0.
 *
 * StaleClientSnapshot = TRUE models the old whole-document write
 * (scores.update of a client entries[] snapshot taken at Init). That is
 * the broken variant: last writer zeros every cell it did not send.
 ***************************************************************************)

EXTENDS Integers, FiniteSets, TLC

CONSTANTS
  Players,             \* player ids in this bound
  Components,          \* component names in this bound
  Calvin, Jenna,       \* two distinct members of Players
  C0, C1,              \* two distinct members of Components
  Military,            \* non-empty instant-victory label
  StaleClientSnapshot  \* FALSE: setComponentScore RMW; TRUE: stale scores.update

ASSUME Calvin \in Players /\ Jenna \in Players /\ Calvin # Jenna
ASSUME C0 \in Components /\ C1 \in Components /\ C0 # C1
ASSUME Players = {Calvin, Jenna}
ASSUME Components = {C0, C1}

VARIABLES
  roster,              \* player ids currently in score.entries
  componentScores,     \* [player |-> [component |-> value]]
  instantVictory,      \* [player |-> label]; "" is null / omitted
  winnerIds,           \* score.winnerIds
  lastWrite,           \* last setComponentScore value per cell (spec ghost)
  wroteCalvinC0,       \* each optional mutation fires at most once
  wroteJennaC1,
  wroteInstant,
  droppedJenna

NullLabel == ""

vars == <<roster, componentScores, instantVictory, winnerIds, lastWrite,
          wroteCalvinC0, wroteJennaC1, wroteInstant, droppedJenna>>

\* Bound has exactly two components; matches sumComponents over that list.
Total(scores, p) == scores[p][C0] + scores[p][C1]

\* computeWinnerIds / computeWinners with winnerRule = "highest".
Winners(scores, instant, live) ==
  IF live = {} THEN {}
  ELSE
    LET inst == {p \in live : instant[p] # NullLabel}
    IN IF inst # {} THEN inst
       ELSE LET totals == {Total(scores, p) : p \in live}
                best == CHOOSE t \in totals : \A u \in totals : u <= t
            IN {p \in live : Total(scores, p) = best}

PatchCell(scores, p, c, v) ==
  [scores EXCEPT ![p][c] = v]

ZeroSnapshot == [q \in Players |-> [d \in Components |-> 0]]

TypeOK ==
  /\ roster \subseteq Players
  /\ roster # {}
  /\ componentScores \in [Players -> [Components -> Int]]
  /\ instantVictory \in [Players -> STRING]
  /\ winnerIds \subseteq Players
  /\ lastWrite \in [Players -> [Components -> Int]]
  /\ wroteCalvinC0 \in BOOLEAN
  /\ wroteJennaC1 \in BOOLEAN
  /\ wroteInstant \in BOOLEAN
  /\ droppedJenna \in BOOLEAN

Init ==
  /\ roster = {Calvin, Jenna}
  /\ componentScores = [p \in Players |-> [c \in Components |-> 0]]
  /\ instantVictory = [p \in Players |-> NullLabel]
  /\ lastWrite = [p \in Players |-> [c \in Components |-> 0]]
  /\ winnerIds = {Calvin, Jenna}   \* tied at 0, highest
  /\ wroteCalvinC0 = FALSE
  /\ wroteJennaC1 = FALSE
  /\ wroteInstant = FALSE
  /\ droppedJenna = FALSE

\* convex/scores.ts setComponentScore(Calvin, components[0], 5)
SetCalvinC0 ==
  /\ Calvin \in roster
  /\ ~wroteCalvinC0
  /\ LET base == IF StaleClientSnapshot THEN ZeroSnapshot ELSE componentScores
         nextScores == PatchCell(base, Calvin, C0, 5)
         nextLast == PatchCell(lastWrite, Calvin, C0, 5)
     IN /\ componentScores' = nextScores
        /\ lastWrite' = nextLast
        /\ winnerIds' = Winners(nextScores, instantVictory, roster)
        /\ wroteCalvinC0' = TRUE
        /\ UNCHANGED <<roster, instantVictory, wroteJennaC1,
                       wroteInstant, droppedJenna>>

\* convex/scores.ts setComponentScore(Jenna, components[1], 7)
SetJennaC1 ==
  /\ Jenna \in roster
  /\ ~wroteJennaC1
  /\ LET base == IF StaleClientSnapshot THEN ZeroSnapshot ELSE componentScores
         nextScores == PatchCell(base, Jenna, C1, 7)
         nextLast == PatchCell(lastWrite, Jenna, C1, 7)
     IN /\ componentScores' = nextScores
        /\ lastWrite' = nextLast
        /\ winnerIds' = Winners(nextScores, instantVictory, roster)
        /\ wroteJennaC1' = TRUE
        /\ UNCHANGED <<roster, instantVictory, wroteCalvinC0,
                       wroteInstant, droppedJenna>>

\* convex/scores.ts setInstantVictory: this player gets the label; others clear.
SetInstantVictoryCalvin ==
  /\ ~wroteInstant
  /\ Calvin \in roster
  /\ LET nextInstant ==
           [q \in Players |-> IF q = Calvin THEN Military ELSE NullLabel]
     IN /\ instantVictory' = nextInstant
        /\ winnerIds' = Winners(componentScores, nextInstant, roster)
        /\ wroteInstant' = TRUE
        /\ UNCHANGED <<roster, componentScores, lastWrite,
                       wroteCalvinC0, wroteJennaC1, droppedJenna>>

\* convex/scores.ts setPlayers: remaining players keep their componentScores.
SetPlayersDropJenna ==
  /\ ~droppedJenna
  /\ Jenna \in roster
  /\ LET nextRoster == {Calvin}
     IN /\ roster' = nextRoster
        /\ winnerIds' = Winners(componentScores, instantVictory, nextRoster)
        /\ droppedJenna' = TRUE
        /\ UNCHANGED <<componentScores, instantVictory, lastWrite,
                       wroteCalvinC0, wroteJennaC1, wroteInstant>>

Next ==
  \/ SetCalvinC0
  \/ SetJennaC1
  \/ SetInstantVictoryCalvin
  \/ SetPlayersDropJenna

Spec == Init /\ [][Next]_vars

-----------------------------------------------------------------------------

\* A committed setComponentScore is still the stored value of that cell
\* for every player still in score.entries.
CellMatchesLastWrite ==
  \A p \in roster, c \in Components:
    componentScores[p][c] = lastWrite[p][c]

\* score.winnerIds equals computeWinnerIds on the stored entries.
WinnersMatch ==
  winnerIds = Winners(componentScores, instantVictory, roster)

\* setInstantVictory keeps a single instant-victory label among live players.
InstantAtMostOne ==
  Cardinality({p \in roster : instantVictory[p] # NullLabel}) <= 1

=============================================================================
