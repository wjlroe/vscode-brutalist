# AGENTS.md

## Changelog

When a change affects people who use the theme, add it to `CHANGELOG.md` in the
same PR. Write what they will notice, not how it was done. Leave out CI, scripts
and samples.

Put entries under `## Unreleased` at the top, and add that heading if it is
missing. At release, rename it to the new version number.

## Visual references

When a change affects how a theme looks, or when you ask the user to choose
between colours, show images of every element affected, in each theme affected.
Make them as HTML mock-ups. `example.jpg` and `example-dark.jpg` are for the
README and show only a few of the elements that the themes style.

1. List the elements affected, for example search matches, diff lines, the
   terminal or Markdown headings.
2. In a temporary directory, write an HTML page that draws each element with its
   surroundings, such as a whole status bar around one item. Show before and
   after, or one labelled block for each option. Give the hex colours and the
   text contrast (the minimum is 4.5) for each.
3. Take the colours from the theme JSON files. If the theme does not set a
   colour, use VS Code's default. Include any transparency or colour that VS Code
   draws on top, because this changes the result.
4. Capture the page with `playwright-cli`. It blocks `file://` URLs, so load the
   HTML with `page.setContent` through `run-code --filename`.
5. Look at the image, then show it to the user before you open a PR. Images do
   not appear inline in the Claude Code chat in VS Code, so open it in an editor
   tab with `code --reuse-window <path>` and give its full path.
6. Put the before and after images in the PR description under an "Evidence"
   heading, and say that they are mock-ups. Upload them with
   `gh pr create --attach`, not by committing them.

If the change is also visible in the README images, run `scripts/screenshot.sh`
and commit the new ones.

## Releases

The user publishes to the Marketplace, because it needs their login. The
Marketplace and GitHub must have the same `.vsix` file, so build it once.

1. Merge a PR that sets the new version in `package.json`, `package-lock.json`
   and `CHANGELOG.md`.
2. On an up-to-date `master` with no local changes, run
   `mise exec -- npx vsce package`. Note the commit.
3. Ask the user to install the `.vsix` file, check both themes, and publish it
   with `mise exec -- npx vsce publish --packagePath <file>`.
4. When the user confirms that it is published, create the GitHub release. Use
   the version's changelog section as the notes:
   `gh release create v<version> <file> --target <commit> --title v<version> --notes-file <notes>`
