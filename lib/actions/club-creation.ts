"use server";

import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/db";
import { revalidatePath } from "next/cache";

type CreateClubInput = {
  name: string;
  slug: string;
  description: string | null;
  sports: string[];
  city: string | null;
  country: string | null;
  foundedAt: string | null;
  profileImage: string | null;
  coverImage: string | null;
  isPublic: boolean;
};

type CreateClubResult = {
  clubId: string;
  slug: string;
  membershipCount: number;
};

/**
 * Self-serve club creation action.
 *
 * Key difference from adminCreateClubWithMembershipsAction:
 * - No admin check required -- any authenticated user can create a club
 * - The calling user is automatically assigned as ADMIN
 * - No coach/athlete assignment at creation time (done in onboarding session)
 *
 * Mirrors the shape of adminCreateClubWithMembershipsAction so the
 * underlying DB call stays consistent.
 */
export async function createClubAction(
  input: CreateClubInput
): Promise<CreateClubResult> {
  const { userId: clerkId } = await auth();

  if (!clerkId) {
    throw new Error("You must be signed in to create a club.");
  }

  // Resolve WONE user from Clerk session
  const user = await db.user.findUnique({
    where: { clerkId },
    select: { id: true },
  });

  if (!user) {
    throw new Error(
      "Your account isn't set up yet. Complete your profile before creating a club."
    );
  }

  // Validate slug uniqueness
  const existingSlug = await db.club.findUnique({
    where: { slug: input.slug },
    select: { id: true },
  });

  if (existingSlug) {
    throw new Error(
      `The handle "${input.slug}" is already taken. Try a different one.`
    );
  }

  // Create club + admin membership in a single transaction
  const result = await db.$transaction(async (tx) => {
    const club = await tx.club.create({
      data: {
        name: input.name,
        slug: input.slug,
        description: input.description,
        sports: input.sports,
        city: input.city,
        country: input.country,
        foundedAt: input.foundedAt ? new Date(input.foundedAt) : null,
        profileImage: input.profileImage,
        coverImage: input.coverImage,
        isPublic: input.isPublic,
      },
    });

    // Assign the creating user as ADMIN
    await tx.clubMembership.create({
      data: {
        clubId: club.id,
        userId: user.id,
        role: "ADMIN",
      },
    });

    return club;
  });

  revalidatePath("/clubs");
  revalidatePath(`/clubs/${result.slug}`);
  revalidatePath("/dashboard");

  return {
    clubId: result.id,
    slug: result.slug,
    membershipCount: 1, // just the admin at creation
  };
}
