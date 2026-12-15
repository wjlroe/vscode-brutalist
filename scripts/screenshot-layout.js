async page => {
  const pause = () => page.waitForTimeout(500);

  const goToLine = async line => {
    await page.keyboard.press('Control+g');
    await pause();
    await page.keyboard.type(String(line));
    await pause();
    await page.keyboard.press('Enter');
    await pause();
  };

  await page.waitForSelector('.monaco-editor .view-lines', { timeout: 30000 });
  await page.waitForSelector('.monaco-workbench.willroe-brutalist-themes-Brutalist-color-theme-json');

  // Drag the sidebar edge to VS Code's minimum sidebar width. Dragging
  // further closes the sidebar. VS Code can undo the drag while it is still
  // laying out the window, so try again until the width sticks.
  const minWidth = 170;
  for (let attempt = 0; attempt < 5; attempt++) {
    await page.waitForTimeout(1000);
    const sidebar = await page.locator('.part.sidebar').boundingBox();
    if (sidebar.width <= minWidth + 5) break;
    const sashX = sidebar.x + sidebar.width;
    const sashY = sidebar.y + sidebar.height / 2;
    await page.mouse.move(sashX, sashY);
    await page.mouse.down();
    await page.mouse.move(sidebar.x + minWidth, sashY, { steps: 10 });
    await page.mouse.up();
  }

  // Go to line centres the line, so these show roughly 450-482 and 166-198.
  await page.locator('.monaco-editor .view-lines').first().click();
  await goToLine(466);

  await page.keyboard.press('Meta+Backslash');
  await pause();
  await page.keyboard.press('Meta+p');
  await pause();
  await page.keyboard.type('file.c');
  await pause();
  await page.keyboard.press('Enter');
  await pause();
  await goToLine(182);

  // Move the mouse off the editors so the folding arrows and scrollbars
  // fade out, and give the fonts time to load.
  await page.mouse.move(1, 1);
  await page.waitForTimeout(2000);
}
