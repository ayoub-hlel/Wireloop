<script lang="ts">
  import { goto } from "$app/navigation";
  import { onMount } from "svelte";
  import AuthShell from "$lib/components/auth/AuthShell.svelte";
  import { authClient } from "$lib/client/auth-client";

  let username = $state("");
  let bio = $state("");
  let avatarFile = $state<File | null>(null);
  let avatarPreview = $state("");
  let error = $state("");
  let submitting = $state(false);
  let done = $state(false);
  let loading = $state(true);
  let emailVerified = $state(false);
  let userEmail = $state("");
  let resendCooldown = $state(0);
  let resendLoading = $state(false);
  let resendSent = $state(false);

  const canSubmit = $derived(!submitting && !done && username.trim().length > 0);

  onMount(async () => {
    try {
      const { data } = await authClient.getSession();
      if (!data) {
        goto("/login", { replaceState: true });
        return;
      }
      userEmail = data.user.email;
      emailVerified = data.user.emailVerified;
      username = data.user.name ?? "";
    } catch {
      goto("/login", { replaceState: true });
    } finally {
      loading = false;
    }
  });

  function handleAvatarChange(e: Event) {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) {
      avatarFile = file;
      avatarPreview = URL.createObjectURL(file);
    }
  }

  async function completeProfile() {
    error = "";
    submitting = true;
    try {
      let profileImageUrl = "";

      if (avatarFile) {
        const formData = new FormData();
        formData.append("avatar", avatarFile);
        const uploadRes = await fetch("/api/upload/avatar", {
          method: "POST",
          body: formData,
        });
        if (!uploadRes.ok) throw new Error("Avatar upload failed");
        const { url } = (await uploadRes.json()) as { url: string };
        profileImageUrl = url;
      }

      const res = await fetch("/api/mutation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "users:updateUserProfile",
          args: {
            username,
            bio: bio || undefined,
            profileImage: profileImageUrl || undefined,
          },
        }),
      });
      if (!res.ok) throw new Error("Failed to save profile");

      done = true;
    } catch (e: unknown) {
      error = e instanceof Error ? e.message : "Something went wrong";
    } finally {
      submitting = false;
    }
  }

  async function handleResend() {
    resendLoading = true;
    error = "";
    try {
      await authClient.sendVerificationEmail({
        email: userEmail,
        callbackURL: "/onboarding",
      });
      resendSent = true;
      resendCooldown = 60;
      const interval = setInterval(() => {
        resendCooldown--;
        if (resendCooldown <= 0) clearInterval(interval);
      }, 1000);
    } catch (e: unknown) {
      error = e instanceof Error ? e.message : "Failed to resend";
    } finally {
      resendLoading = false;
    }
  }

  async function goToProjects() {
    await goto("/projects");
  }
</script>

<svelte:head>
  <title>Wireloop — Set Up Profile</title>
</svelte:head>

<AuthShell
  eyebrow={loading ? "ACCOUNT SETUP" : !emailVerified ? "STEP 1 OF 2" : done ? "COMPLETE" : "STEP 2 OF 2"}
  title={loading ? "Loading..." : !emailVerified ? "Verify Your Email" : done ? "You're all set!" : "Set Up Your Profile"}
  description={loading ? "" : !emailVerified ? "Check your email to continue" : done ? "Your profile is ready. Start building." : "Add a profile picture and bio to personalize your account."}
>
  {#if error}
    <div class="wl-alert wl-alert-danger" role="alert">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="onb-alert-icon shrink-0">
        <circle cx="12" cy="12" r="10" />
        <line x1="12" y1="8" x2="12" y2="12" />
        <line x1="12" y1="16" x2="12.01" y2="16" />
      </svg>
      <span>{error}</span>
    </div>
  {/if}

  {#if loading}
    <div class="flex justify-center py-8" role="status" aria-label="Loading">
      <div class="onb-spinner"></div>
    </div>
  {:else if !emailVerified}
    <div class="flex flex-col items-center gap-4 py-2 text-center">
      <div class="flex h-12 w-12 items-center justify-center rounded-full border border-border bg-card/50 text-foreground">
        <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
        </svg>
      </div>
      <p class="wl-subtitle">
        We sent a verification email to <strong class="font-medium text-foreground">{userEmail}</strong>.
        Click the link in the email to verify your account.
      </p>
      {#if resendSent}
        <p class="wl-caption text-accent">A new verification email has been sent.</p>
      {/if}
      <button
        type="button"
        class="wl-btn wl-btn-ghost wl-btn-block mt-1"
        onclick={handleResend}
        disabled={resendCooldown > 0 || resendLoading}
      >
        {resendLoading ? "Sending..." : resendCooldown > 0 ? `Resend in ${resendCooldown}s` : "Resend verification email"}
      </button>
    </div>
  {:else if done}
    <div class="flex flex-col items-center gap-4 py-2 text-center">
      <div class="flex h-12 w-12 items-center justify-center rounded-full border border-border bg-card/50 text-foreground">
        <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M5 13l4 4L19 7" />
        </svg>
      </div>
      <p class="wl-subtitle">Your account is ready. Start building.</p>
      <button type="button" class="wl-btn wl-btn-primary wl-btn-lg wl-btn-block" onclick={goToProjects}>
        Get Started
      </button>
    </div>
  {:else}
    <form onsubmit={(e) => { e.preventDefault(); completeProfile(); }} class="flex flex-col gap-3">
      <div class="flex flex-col items-center gap-2.5">
        <label for="avatar-upload" class="avatar-pick cursor-pointer" aria-label="Upload profile picture">
          <span class="wl-avatar avatar-preview">
            {#if avatarPreview}
              <img src={avatarPreview} alt="Avatar" />
            {:else}
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
            {/if}
          </span>
        </label>
        <input id="avatar-upload" type="file" accept="image/*" class="hidden" onchange={handleAvatarChange} />
        <label for="avatar-upload" class="wl-btn wl-btn-ghost wl-btn-sm cursor-pointer">
          {avatarPreview ? "Change photo" : "Add photo"}
        </label>
        <span class="wl-help">Click to add profile picture (optional)</span>
      </div>

      <div class="wl-field">
        <label for="onboarding-email" class="wl-label">Email</label>
        <input id="onboarding-email" type="email" value={userEmail} disabled class="wl-input" />
      </div>

      <div class="wl-field">
        <label for="onboarding-username" class="wl-label">Username</label>
        <input id="onboarding-username" name="username" type="text" bind:value={username} placeholder="Choose a username" required class="wl-input" />
        <p class="wl-help">2–30 characters. Letters, numbers, hyphens and underscores.</p>
      </div>

      <div class="wl-field">
        <label for="onboarding-bio" class="wl-label">Bio</label>
        <textarea id="onboarding-bio" name="bio" placeholder="Tell us about yourself..." bind:value={bio} rows={3} class="wl-textarea" maxlength={500}></textarea>
      </div>

      <button type="submit" class="wl-btn wl-btn-primary wl-btn-lg wl-btn-block mt-1" disabled={!canSubmit}>
        {submitting ? "Saving..." : "Complete Setup"}
      </button>
      <button type="button" class="wl-btn wl-btn-ghost wl-btn-block" onclick={completeProfile} disabled={!canSubmit}>
        Skip for now
      </button>
    </form>
  {/if}
</AuthShell>

<style>
  .onb-alert-icon {
    width: 15px;
    height: 15px;
    margin-top: 2px;
  }
  .onb-spinner {
    width: 2rem;
    height: 2rem;
    border-radius: 999px;
    border: 2px solid hsl(var(--border));
    border-top-color: hsl(var(--foreground));
    animation: wl-spin var(--ds-duration-slow) linear infinite;
  }
  .avatar-pick {
    display: inline-block;
  }
  .avatar-preview {
    width: 4rem;
    height: 4rem;
    transition:
      border-color var(--ds-duration-fast) ease,
      background var(--ds-duration-fast) ease;
  }
  .avatar-preview svg {
    width: 1.5rem;
    height: 1.5rem;
    color: hsl(var(--muted-foreground));
  }
  .avatar-pick:hover .avatar-preview {
    border-color: hsl(var(--border-strong));
    background: hsl(var(--foreground) / 0.07);
  }
</style>
