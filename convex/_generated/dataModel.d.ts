/* eslint-disable */
import type { GenericId } from "convex/values";

export type Id<TableName extends string> = GenericId<TableName>;

export type DataModel = {
  games: {
    document: {
      _id: Id<"games">;
      _creationTime: number;
      name: string;
      imageStorageId?: Id<"_storage">;
      imageUrl?: string;
      components: string[];
      minPlayers: number;
      maxPlayers: number;
      winnerRule: "highest" | "lowest";
      notes?: string;
    };
    fieldPaths: string;
    indexes: {
      by_name: ["name", "_creationTime"];
    };
    searchIndexes: Record<string, never>;
    vectorIndexes: Record<string, never>;
  };
  players: {
    document: {
      _id: Id<"players">;
      _creationTime: number;
      name: string;
      photoStorageId?: Id<"_storage">;
      photoUrl?: string;
    };
    fieldPaths: string;
    indexes: {
      by_name: ["name", "_creationTime"];
    };
    searchIndexes: Record<string, never>;
    vectorIndexes: Record<string, never>;
  };
  scores: {
    document: {
      _id: Id<"scores">;
      _creationTime: number;
      gameId: Id<"games">;
      playedAt: number;
      entries: Array<{
        playerId: Id<"players">;
        componentScores: Record<string, number>;
        total: number;
      }>;
      winnerIds: Array<Id<"players">>;
      notes?: string;
    };
    fieldPaths: string;
    indexes: {
      by_playedAt: ["playedAt", "_creationTime"];
      by_game: ["gameId", "_creationTime"];
    };
    searchIndexes: Record<string, never>;
    vectorIndexes: Record<string, never>;
  };
};

export type Doc<TableName extends keyof DataModel> =
  DataModel[TableName]["document"];
