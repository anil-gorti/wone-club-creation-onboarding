"use client";

import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { Upload, X, CheckCircle2 } from "lucide-react";
import Image from "next/image";
import { useAuth } from "@clerk/nextjs";
import { useRouter } from "next/navigation";

import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";

import { createClubAction } from "@/lib/actions/club-creation";
import { getSupabaseClient } from "@/lib/supabase/client";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const CLUB_IMAGE_BUCKET = "club-images";
const MAX_FILE_SIZE = 4 * 1024 * 1024;
const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];

const SPORTS = [
  "Running",
  "Swimming",
  "Cycling",
  "Triathlon",
  "Hyrox",
  "Functional Fitness",
] as const;

type Sport = (typeof SPORTS)[number];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/['"]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/--+/g, "-");
}

// ---------------------------------------------------------------------------
// Image upload field (reused from admin tool, self-contained)
// ---------------------------------------------------------------------------

type ImageUploadFieldProps = {
  label: string;
  fieldId: string;
  value: string;
  onChange: (path: string) => void;
  pathPrefix: string;
  disabled?: boolean;
  helperText?: string;
};

function ImageUploadField({
  label,
  fieldId,
  value,
  onChange,
  pathPrefix,
  disabled,
  helperText,
}: ImageUploadFieldProps) {
  const { getToken } = useAuth();
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  useEffect(() => {
    if (!value && !uploading && previewUrl) {
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
    }
  }, [value, uploading, previewUrl]);

  const handleFileChange = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];

    if (file.size > MAX_FILE_SIZE) {
      toast.error("Image too large (max 4MB)");
      return;
    }
    if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
      toast.error("Use JPEG, PNG, or WEBP");
      return;
    }

    setUploading(true);
    const optimisticPreview = URL.createObjectURL(file);
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return optimisticPreview;
    });

    try {
      const token = await getToken({ template: "supabase" });
      if (!token) throw new Error("Not authenticated");

      const supabase = getSupabaseClient(token);
      const filePath = `${pathPrefix}/${crypto.randomUUID()}-${file.name}`;

      const { data: uploadData, error: uploadError } = await supabase.storage
        .from(CLUB_IMAGE_BUCKET)
        .upload(filePath, file);

      if (uploadError || !uploadData) {
        throw new Error(uploadError?.message ?? "Upload failed");
      }

      onChange(uploadData.path);
      toast.success("Image uploaded");
    } catch (error) {
      console.error(error);
      toast.error(error instanceof Error ? error.message : "Upload failed");
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
    } finally {
      setUploading(false);
    }
  };

  const handleClear = () => {
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    onChange("");
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Label htmlFor={fieldId} className="text-stone-700">
          {label}
        </Label>
        {(value || previewUrl) && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={handleClear}
            disabled={disabled || uploading}
            aria-label="Remove image"
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>
      <label className="flex flex-col items-center justify-center w-full h-24 border-2 border-dashed border-stone-200 rounded-lg cursor-pointer bg-white hover:bg-stone-50 transition-colors">
        <div className="flex flex-col items-center justify-center px-4">
          <Upload className="w-5 h-5 mb-1 text-stone-400" />
          <p className="text-xs text-stone-400 text-center">
            <span className="font-semibold">Click to upload</span> or drag and drop
          </p>
          <p className="text-[11px] text-stone-400">PNG, JPG, WEBP (max 4MB)</p>
        </div>
        <Input
          id={fieldId}
          type="file"
          accept="image/png, image/jpeg, image/webp"
          className="hidden"
          onChange={(e) => handleFileChange(e.target.files)}
          disabled={disabled || uploading}
        />
      </label>
      {helperText && <p className="text-xs text-stone-400">{helperText}</p>}
      {previewUrl && (
        <div className="relative w-full rounded-md overflow-hidden border border-stone-200 max-w-xs">
          <Image
            src={previewUrl}
            alt={`${label} preview`}
            width={320}
            height={140}
            className="w-full h-28 object-cover"
          />
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Sport selector
// ---------------------------------------------------------------------------

function SportSelector({
  selected,
  onChange,
  disabled,
}: {
  selected: Sport[];
  onChange: (sports: Sport[]) => void;
  disabled?: boolean;
}) {
  const toggle = (sport: Sport) => {
    if (selected.includes(sport)) {
      onChange(selected.filter((s) => s !== sport));
    } else {
      onChange([...selected, sport]);
    }
  };

  return (
    <div className="flex flex-wrap gap-2">
      {SPORTS.map((sport) => {
        const active = selected.includes(sport);
        return (
          <button
            key={sport}
            type="button"
            onClick={() => toggle(sport)}
            disabled={disabled}
            className={`
              px-3 py-1.5 rounded-full text-sm font-medium border transition-all
              ${
                active
                  ? "bg-orange-600 border-orange-600 text-white shadow-sm"
                  : "bg-white border-stone-200 text-stone-600 hover:border-orange-300 hover:text-orange-600"
              }
              disabled:opacity-50 disabled:cursor-not-allowed
            `}
          >
            {sport}
          </button>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Success state
// ---------------------------------------------------------------------------

function SuccessCard({ clubName, clubSlug }: { clubName: string; clubSlug: string }) {
  const router = useRouter();

  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-10 text-center space-y-5 shadow-sm">
      <div className="flex justify-center">
        <CheckCircle2 className="h-12 w-12 text-orange-500" strokeWidth={1.5} />
      </div>
      <div className="space-y-2">
        <h2 className="text-xl font-bold text-stone-900">{clubName} is live</h2>
        <p className="text-sm text-stone-500 max-w-sm mx-auto">
          Your club is set up. We will reach out to schedule your 30-minute
          onboarding session -- where we will load your athlete roster together.
        </p>
      </div>
      <div className="inline-flex items-center gap-2 rounded-lg bg-stone-100 px-4 py-2 text-sm text-stone-600">
        <span className="text-stone-400">wone.app/clubs/</span>
        <span className="font-semibold text-stone-800">{clubSlug}</span>
      </div>
      <div className="flex justify-center gap-3 pt-2">
        <Button
          variant="outline"
          onClick={() => router.push(`/clubs/${clubSlug}`)}
        >
          View club
        </Button>
        <Button
          className="bg-orange-600 hover:bg-orange-700 text-white"
          onClick={() => router.push("/dashboard")}
        >
          Go to dashboard
        </Button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main form
// ---------------------------------------------------------------------------

export function ClubSetupForm() {
  const router = useRouter();

  const [clubName, setClubName] = useState("");
  const [clubSlug, setClubSlug] = useState("");
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [description, setDescription] = useState("");
  const [sports, setSports] = useState<Sport[]>([]);
  const [city, setCity] = useState("");
  const [country, setCountry] = useState("India");
  const [foundedAt, setFoundedAt] = useState("");
  const [profileImage, setProfileImage] = useState("");
  const [coverImage, setCoverImage] = useState("");
  const [isPublic, setIsPublic] = useState(true);

  const [created, setCreated] = useState<{ name: string; slug: string } | null>(null);

  useEffect(() => {
    if (!slugManuallyEdited) {
      setClubSlug(slugify(clubName));
    }
  }, [clubName, slugManuallyEdited]);

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!clubName.trim()) throw new Error("Club name is required");
      if (!clubSlug.trim()) throw new Error("Club URL handle is required");
      if (sports.length === 0) throw new Error("Select at least one sport");

      return createClubAction({
        name: clubName.trim(),
        slug: clubSlug.trim(),
        description: description.trim() || null,
        sports,
        city: city.trim() || null,
        country: country.trim() || null,
        foundedAt: foundedAt || null,
        profileImage: profileImage || null,
        coverImage: coverImage || null,
        isPublic,
      });
    },
    onSuccess: (res) => {
      setCreated({ name: clubName, slug: res.slug });
    },
    onError: (e) => {
      toast.error(e instanceof Error ? e.message : "Something went wrong");
    },
  });

  const submitting = createMutation.isPending;
  const slugPrefix = `clubs/${clubSlug || slugify(clubName) || "new-club"}`;

  if (created) {
    return <SuccessCard clubName={created.name} clubSlug={created.slug} />;
  }

  return (
    <div className="space-y-6">
      {/* Step 1: Identity */}
      <section className="rounded-2xl border border-stone-200 bg-white p-6 space-y-5 shadow-sm">
        <div>
          <h2 className="text-base font-semibold text-stone-800">Club identity</h2>
          <p className="text-sm text-stone-400 mt-0.5">
            What your club is called and where it lives on WONE.
          </p>
        </div>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="club-name" className="text-stone-700">
              Club name <span className="text-red-500">*</span>
            </Label>
            <Input
              id="club-name"
              value={clubName}
              onChange={(e) => setClubName(e.target.value)}
              placeholder="e.g. Runners360"
              disabled={submitting}
              className="bg-stone-50 border-stone-200 focus-visible:ring-orange-400"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="club-slug" className="text-stone-700">
              URL handle <span className="text-red-500">*</span>
            </Label>
            <div className="flex items-center rounded-md border border-stone-200 bg-stone-50 overflow-hidden focus-within:ring-2 focus-within:ring-orange-400">
              <span className="px-3 py-2 text-sm text-stone-400 select-none border-r border-stone-200 bg-stone-100">
                wone.app/clubs/
              </span>
              <input
                id="club-slug"
                value={clubSlug}
                onChange={(e) => {
                  setSlugManuallyEdited(true);
                  setClubSlug(slugify(e.target.value));
                }}
                placeholder="runners360"
                disabled={submitting}
                className="flex-1 px-3 py-2 text-sm bg-transparent outline-none text-stone-800 placeholder:text-stone-300"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="description" className="text-stone-700">
              About the club
            </Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="A short line about your club's community, focus, or philosophy."
              disabled={submitting}
              rows={3}
              className="bg-stone-50 border-stone-200 focus-visible:ring-orange-400 resize-none"
            />
          </div>
        </div>
      </section>

      {/* Step 2: Sport */}
      <section className="rounded-2xl border border-stone-200 bg-white p-6 space-y-4 shadow-sm">
        <div>
          <h2 className="text-base font-semibold text-stone-800">
            Sport <span className="text-red-500">*</span>
          </h2>
          <p className="text-sm text-stone-400 mt-0.5">
            Select all that apply. You can update this later.
          </p>
        </div>
        <SportSelector
          selected={sports}
          onChange={setSports}
          disabled={submitting}
        />
        {sports.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {sports.map((s) => (
              <Badge
                key={s}
                variant="outline"
                className="text-orange-700 border-orange-200 bg-orange-50 text-xs"
              >
                {s}
              </Badge>
            ))}
          </div>
        )}
      </section>

      {/* Step 3: Location */}
      <section className="rounded-2xl border border-stone-200 bg-white p-6 space-y-4 shadow-sm">
        <div>
          <h2 className="text-base font-semibold text-stone-800">Location</h2>
          <p className="text-sm text-stone-400 mt-0.5">
            Helps athletes find your club.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="city" className="text-stone-700">
              City
            </Label>
            <Input
              id="city"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="e.g. Bengaluru"
              disabled={submitting}
              className="bg-stone-50 border-stone-200 focus-visible:ring-orange-400"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="country" className="text-stone-700">
              Country
            </Label>
            <Input
              id="country"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              disabled={submitting}
              className="bg-stone-50 border-stone-200 focus-visible:ring-orange-400"
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="founded-at" className="text-stone-700">
              Founded date (optional)
            </Label>
            <Input
              id="founded-at"
              type="date"
              value={foundedAt}
              onChange={(e) => setFoundedAt(e.target.value)}
              disabled={submitting}
              className="bg-stone-50 border-stone-200 focus-visible:ring-orange-400 max-w-xs"
            />
          </div>
        </div>
      </section>

      {/* Step 4: Branding */}
      <section className="rounded-2xl border border-stone-200 bg-white p-6 space-y-4 shadow-sm">
        <div>
          <h2 className="text-base font-semibold text-stone-800">Branding</h2>
          <p className="text-sm text-stone-400 mt-0.5">
            Optional. You can always add images after the club is created.
          </p>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <ImageUploadField
            label="Club logo"
            fieldId="profile-image"
            value={profileImage}
            onChange={setProfileImage}
            pathPrefix={`${slugPrefix}/profile`}
            disabled={submitting}
            helperText="Square format works best."
          />
          <ImageUploadField
            label="Cover image"
            fieldId="cover-image"
            value={coverImage}
            onChange={setCoverImage}
            pathPrefix={`${slugPrefix}/cover`}
            disabled={submitting}
            helperText="Wide banner for your club header."
          />
        </div>
        <div className="flex items-center justify-between rounded-xl border border-stone-200 bg-stone-50 p-4">
          <div className="space-y-0.5">
            <p className="text-sm font-medium text-stone-800">Make club discoverable</p>
            <p className="text-xs text-stone-400">
              Athletes outside your club can find and view it.
            </p>
          </div>
          <Switch
            checked={isPublic}
            onCheckedChange={setIsPublic}
            disabled={submitting}
            className="data-[state=checked]:bg-orange-600"
          />
        </div>
      </section>

      {/* Submit */}
      <div className="flex justify-between items-center pt-1">
        <p className="text-xs text-stone-400">
          You will be set as the club admin automatically.
        </p>
        <Button
          type="button"
          className="bg-orange-600 hover:bg-orange-700 text-white px-6"
          onClick={() => createMutation.mutate()}
          disabled={
            submitting || !clubName.trim() || !clubSlug.trim() || sports.length === 0
          }
        >
          {submitting ? "Creating your club..." : "Create club"}
        </Button>
      </div>
    </div>
  );
}
