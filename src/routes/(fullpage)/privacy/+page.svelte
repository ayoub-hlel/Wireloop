<script lang="ts">
  import AuthShell from "$lib/components/auth/AuthShell.svelte";

  const sections = [
    { id: "consent", label: "Consent" },
    { id: "information-we-collect", label: "Information we collect" },
    { id: "how-we-use-your-information", label: "How we use your information" },
    { id: "cookies", label: "Cookies" },
    { id: "childrens-information", label: "Children's Information" },
  ];
</script>

<svelte:head>
  <title>Wireloop — Privacy Policy</title>
  <meta name="description" content="How Wireloop collects, uses, and protects your information." />
</svelte:head>

<AuthShell
  layout="page"
  eyebrow="Privacy"
  title="Privacy Policy for Wireloop"
  description="How Wireloop collects, uses, and protects your information."
>
  <div class="privacy-layout">
    <nav class="privacy-toc" aria-label="On this page">
      <span class="wl-eyebrow">On this page</span>
      <ul>
        {#each sections as section (section.id)}
          <li><a href={`#${section.id}`}>{section.label}</a></li>
        {/each}
      </ul>
    </nav>

    <article class="wl-prose privacy-article">
      <p>
        At Wireloop, accessible from https://arduino-workflow-builder.org, one of our
        main priorities is the privacy of our visitors. This Privacy Policy
        document contains types of information that is collected and recorded by
        Wireloop and how we use it.
      </p>

      <p>
        If you have additional questions or require more information about our
        Privacy Policy, do not hesitate to contact us.
      </p>

      <p>
        This Privacy Policy applies only to our online activities and is valid for
        visitors to our website with regards to the information that they shared
        and/or collect in Wireloop. This policy is not applicable to any
        information collected offline or via channels other than this website.
      </p>

      <h2 id="consent">Consent</h2>
      <p>By using our website, you hereby consent to our Privacy Policy and agree to its terms.</p>

      <h2 id="information-we-collect">Information we collect</h2>
      <p>
        The personal information that you are asked to provide, and the reasons why
        you are asked to provide it, will be made clear to you at the point we ask
        you to provide your personal information.
      </p>
      <p>
        When you register for an Account, we may ask for your contact information,
        including items such as name, email address, and username.
      </p>

      <h2 id="how-we-use-your-information">How we use your information</h2>
      <p>We use the information we collect in various ways, including to:</p>
      <ul>
        <li>Provide, operate, and maintain our website</li>
        <li>Improve, personalize, and expand our website</li>
        <li>Understand and analyze how you use our website</li>
        <li>Communicate with you for customer service and updates</li>
        <li>Find and prevent fraud</li>
      </ul>

      <h2 id="cookies">Cookies</h2>
      <p>
        Wireloop uses cookies to store information including visitors' preferences
        and the pages on the website that the visitor accessed. This information is
        used to optimize the users' experience by customizing our page content.
      </p>

      <h2 id="childrens-information">Children's Information</h2>
      <p>
        Wireloop does not knowingly collect any Personal Identifiable Information
        from children under the age of 13. If you think that your child provided
        this kind of information on our website, we strongly encourage you to
        contact us immediately.
      </p>
    </article>
  </div>

  {#snippet after()}
    <a href="/signup" class="wl-btn wl-btn-ghost wl-btn-sm privacy-back">Back to sign up</a>
  {/snippet}
</AuthShell>

<style>
  .privacy-layout {
    display: grid;
    grid-template-columns: 170px minmax(0, 1fr);
    gap: 3rem;
    align-items: start;
  }

  .privacy-toc {
    position: sticky;
    top: 6.5rem;
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    padding-top: 0.15rem;
  }

  .privacy-toc ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 0.55rem;
  }

  .privacy-toc a {
    display: inline-block;
    font-size: 13px;
    line-height: 1.4;
    color: hsl(var(--muted-foreground));
    text-decoration: none;
    transition: color var(--ds-duration-fast) ease;
  }

  .privacy-toc a:hover {
    color: hsl(var(--foreground));
  }

  .privacy-article {
    min-width: 0;
  }

  .privacy-article :global(h2) {
    scroll-margin-top: 6.5rem;
  }

  .privacy-back {
    margin-top: 0.25rem;
  }

  @media (max-width: 860px) {
    .privacy-layout {
      grid-template-columns: minmax(0, 1fr);
      gap: 2rem;
    }

    .privacy-toc {
      position: static;
      padding-bottom: 1rem;
      border-bottom: 1px solid hsl(var(--border));
    }

    .privacy-toc ul {
      flex-direction: row;
      flex-wrap: wrap;
      gap: 0.4rem 1rem;
    }
  }
</style>
