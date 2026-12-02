# Your own browser extension

Your agents can live in a Chrome side panel — on any page, alongside whatever
the person is reading, with your name and your icon on it. This is what that
takes.

The extension is a published Chrome item, not a setting, so there is one
extension per deployment and it cannot be pointed somewhere else afterwards.
Everything below is a one-time setup; after it, new versions ship on their own.

## What you get

- A Chrome side panel carrying **your name, your description and your icon**, in
  English, Spanish, French and Chinese.
- It opens **your** agents, from **your** deployment, with your own sign-in.
- The agent can read and act on the page the person is looking at ("Cowork"),
  with the same approval controls as the desktop app.

## Which of the two it is

**You run the web app, ibl.ai runs the platform.** Sign-in, the agents and the
chat all stay on ibl.ai. You give us the four things in the checklist below and
we build and publish the extension for you.

**You run the whole platform.** You also have your own sign-in host and your own
API hosts. You build and publish the extension yourself — we give you the
builder and you keep your own release schedule. You will need someone
comfortable running a command-line build.

If you are not sure which you are, you are almost certainly the first.

## What we need from you

1. **Your app's web address** — `https://…`. It must be https; a plain `http`
   address cannot be used.
2. **A name** (up to 75 characters) and **a one-line description** (up to 132).
   These are what people see in the Chrome Web Store and on the toolbar button.
   One English description is enough — we put your name into the other three
   languages for you.
3. **Two icons**, PNG, 32×32 and 128×128. Optionally a logo (SVG) for the
   moment the panel is opening.
4. **Who owns the Chrome Web Store listing.** See below — this is the one
   decision worth making deliberately.

## Who owns the listing

A Chrome extension is published by a Google account that has paid Google's
one-time $5 developer registration. Either:

- **You own it.** Your name is the publisher, the listing is yours, and you can
  move it to another provider later. You register the account, pay the $5, and
  give us four API values from it so our build can upload to it. Recommended if
  the extension is part of your product.
- **ibl.ai owns it.** Nothing for you to set up; the publisher shown is ibl.ai.
  Simpler, and fine when the extension is an internal tool for your staff.

## How people install it

Three ways, and the right one is usually not the first:

- **A public Web Store listing** — searchable, anyone can install. Needs Google's
  review (below).
- **An unlisted listing** — installable by anyone with the link, but not
  searchable. Still reviewed. This is the usual choice: your staff or customers
  get a link, and you are not running a public storefront.
- **Managed installation** — if your organization manages Chrome centrally, the
  extension can be installed for everyone automatically, with no store listing
  and no review. The best option for rolling out to employees.

## What to expect on timing

Google reviews extensions before they go live. Ours asks for two things that
attract a closer look: permission to read and act on any page (that is the
point of it) and permission to send real clicks and keystrokes (so the agent
works on pages that ignore scripted input). We give you the wording to justify
both — we have been through it — but **budget days, and occasionally two to
three weeks, for a first review.** Updates after that are usually quick.
Managed installation skips review entirely.

## One ordering detail that trips people up

Signing in from a browser extension goes through a web address derived from the
extension's own Chrome ID, and that ID only exists once the listing has been
created. So the order is:

1. Create the listing (an empty draft upload is enough) → Chrome assigns the ID.
2. Tell us the ID. We allow it on the sign-in host — ours if ibl.ai runs your
   platform, yours if you run it.
3. Then publish for real.

Skip step 2 and the extension installs cleanly and then cannot sign anyone in.

## What will not work

- **Pointing one extension at two deployments.** The address is fixed when the
  extension is built. Two deployments mean two extensions.
- **An extension newer than your app.** The panel and your deployment are
  released together. If you pin your app to an older version, tell us — we will
  build against it rather than let the panel ask for something your app does not
  have.
- **Firefox, Safari, Edge.** Chrome only today. Edge can install Chrome
  extensions, but we do not test it.

## Keeping it up to date

Once published, new versions are built and uploaded by us (or by you, if you
build your own) and Chrome updates everyone automatically within a few hours.
You do not need to tell your people to do anything.
