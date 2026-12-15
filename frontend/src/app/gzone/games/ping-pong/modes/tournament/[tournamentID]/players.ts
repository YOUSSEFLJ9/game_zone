// Moved out of page.tsx: a Next.js page file may only export the page.
import { fetchUserById } from "@/app/lib/apiDashboard";
import type { Player } from "../context/TreeTournamentContext";

export async function getNameAndAvatarFromId(id: number) {
  try {
    const data = await fetchUserById(id);
    return {
      name: data.userName,
      avatarUrl: data.imageUrl,
    };
  } catch (error) {
    console.error("Error fetching user by ID:", error);
    return {
      name: `playerId_${id}`,
      avatarUrl: `https://i.pravatar.cc/150?u=${id}`,
    };
  }
}

export const makePlayersFromIds = async (ids: number[]): Promise<Player[]> => {
  const players = await Promise.all(
    ids.map(async (id) => {
      const { name, avatarUrl } = await getNameAndAvatarFromId(id);
      return { id, name, avatarUrl, status: "pending" as const };
    })
  );
  return players;
};

export const makePlayerFromId = async (id: number): Promise<Player> => {
  const { name, avatarUrl } = await getNameAndAvatarFromId(id);
  return { id, name, avatarUrl, status: "pending" as const };
}
