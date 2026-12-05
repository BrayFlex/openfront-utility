import { createClipboardManager } from "./app/clipboard.js";
import { initCanvasStatus } from "./app/canvasStatus.js";
import { initColorPresetControls } from "./app/colorPresets.js";
import { copyText } from "./app/copyText.js";
import { createDrawingTools } from "./app/drawingTools.js";
import {
  buildDevStorageOutput,
  buildPreviewLink,
} from "./app/exportOutputs.js";
import { setupGridGuides } from "./app/gridGuides.js";
import { createGridManager } from "./app/gridManager.js";
import { setupHistoryShortcuts } from "./app/historyShortcuts.js";
import { initImageImportOverlay } from "./app/imageImportOverlay.js";
import { initInfoModal } from "./app/infoModal.js";
import { initMapSimulation, TEAM_COLOR_HEXES } from "./app/mapSimulation.js";
import {
  decodePatternBase64,
  generatePatternBase64,
} from "./app/patternEncoding.js";
import { createPatternLoader } from "./app/patternLoader.js";
import { initPaneResizeControls } from "./app/paneResizeControls.js";
import { createPreviewRenderer } from "./app/previewRenderer.js";
import { initTeamColorWarning } from "./app/teamColorWarning.js";
import { createToolState } from "./app/toolState.js";
import { createTileGhostRenderer } from "./app/tileGhostRenderer.js";
import { setupToolOptions } from "./app/toolOptions.js";
import { createHistoryManager } from "./app/undoRedo.js";
import { initWorkspaceControls } from "./app/workspaceControls.js";
import { initThemeToggle } from "./app/themeToggle.js";
import { setupOfflineSupport } from "./app/offlineSupport.js";
import { showToast } from "./app/toast.js";

document.addEventListener("DOMContentLoaded", () => {
  const themeToggleEl = document.getElementById("themeToggle") as HTMLInputElement;
  if (themeToggleEl) initThemeToggle(themeToggleEl);

  setupOfflineSupport();

  // ── Element references ───────────────────────────────────────────────────
  const gridDiv = document.getElementById("grid")!;
  const scrapGridDiv = document.getElementById("scrapGrid")!;

  // Tool strip
  const toolButtons = document.querySelectorAll<HTMLButtonElement>("[data-tool]");
  const sizeSlider = document.getElementById("toolSizeSlider") as HTMLInputElement;
  const sizeOutput = document.getElementById("toolSizeOutput") as HTMLInputElement;
  const sizePopover = document.getElementById("sizePopover") as HTMLDivElement;

  // We use sizePopover as the sizeGroup so toolState automatically hides/shows it
  const sizeGroup = sizePopover;

  // Undo / Redo
  const undoBtn = document.getElementById("undoBtn") as HTMLButtonElement;
  const redoBtn = document.getElementById("redoBtn") as HTMLButtonElement;
  const scrapUndoBtn = document.getElementById("scrapUndoBtn") as HTMLButtonElement;
  const scrapRedoBtn = document.getElementById("scrapRedoBtn") as HTMLButtonElement;

  // Edit actions
  const cutBtn = document.getElementById("cutBtn") as HTMLButtonElement;
  const copyBtn = document.getElementById("copyBtn") as HTMLButtonElement;
  const pasteBtn = document.getElementById("pasteBtn") as HTMLButtonElement;

  // Transformations
  const shiftUpBtn = document.getElementById("shiftUpBtn") as HTMLButtonElement;
  const shiftDownBtn = document.getElementById("shiftDownBtn") as HTMLButtonElement;
  const shiftLeftBtn = document.getElementById("shiftLeftBtn") as HTMLButtonElement;
  const shiftRightBtn = document.getElementById("shiftRightBtn") as HTMLButtonElement;
  const flipHBtn = document.getElementById("flipHBtn") as HTMLButtonElement;
  const flipVBtn = document.getElementById("flipVBtn") as HTMLButtonElement;
  const rotateLeftBtn = document.getElementById("rotateLeftBtn") as HTMLButtonElement;
  const rotateRightBtn = document.getElementById("rotateRightBtn") as HTMLButtonElement;
  const deselectBtn = document.getElementById("deselectBtn") as HTMLButtonElement;

  // Canvas controls
  const tileWidthInput = document.getElementById("tileWidth") as HTMLInputElement;
  const tileWidthValue = document.getElementById("tileWidthValue") as HTMLInputElement;
  const tileWidthUpBtn = document.getElementById("tileWidthUp") as HTMLButtonElement;
  const tileWidthDownBtn = document.getElementById("tileWidthDown") as HTMLButtonElement;
  const tileHeightInput = document.getElementById("tileHeight") as HTMLInputElement;
  const tileHeightValue = document.getElementById("tileHeightValue") as HTMLInputElement;
  const tileHeightUpBtn = document.getElementById("tileHeightUp") as HTMLButtonElement;
  const tileHeightDownBtn = document.getElementById("tileHeightDown") as HTMLButtonElement;
  // Scale tabs (replaces dropdown) — drives the pattern scale (encoded scale exponent 0-7)
  const scaleTabs = document.querySelectorAll<HTMLButtonElement>("#scaleTabs .ctrl-tab");
  const setScale = (value: number) => {
    const clamped = Math.max(0, Math.min(2, value));
    scaleTabs.forEach((tab) => {
      const isSelected = parseInt(tab.dataset.scale ?? "0") === clamped;
      tab.classList.toggle("selected", isSelected);
      tab.setAttribute("aria-selected", isSelected ? "true" : "false");
    });
  };
  const invertBtn = document.getElementById("invertBtn") as HTMLButtonElement;
  const clearBtn = document.getElementById("clearBtn") as HTMLButtonElement;

  // Canvas tab switcher
  const canvasTabMain = document.getElementById("canvasTabMain") as HTMLButtonElement;
  const canvasTabScrap = document.getElementById("canvasTabScrap") as HTMLButtonElement;
  const mainViewport = document.getElementById("gridViewport") as HTMLElement;
  const scrapViewport = document.getElementById("scrapViewport") as HTMLElement;

  // Import
  const base64Input = document.getElementById("base64Input") as HTMLInputElement;
  const loadBtn = document.getElementById("loadBtn") as HTMLButtonElement;

  // Export / Import toggle
  const exportTabBtn = document.getElementById("exportTabBtn") as HTMLButtonElement;
  const importTabBtn = document.getElementById("importTabBtn") as HTMLButtonElement;
  const exportPanel = document.getElementById("exportPanel") as HTMLElement;
  const importPanel = document.getElementById("importPanel") as HTMLElement;

  // Copy buttons
  const copyPatternBtn = document.getElementById("copyPatternBtn") as HTMLButtonElement;
  const copyDevStorageBtn = document.getElementById("copyDevStorageBtn") as HTMLButtonElement;
  const copyPreviewBtn = document.getElementById("copyPreviewBtn") as HTMLButtonElement;

  // Preview panel
  const previewCanvas = document.getElementById("preview") as HTMLCanvasElement;
  const previewPrimaryColor = document.getElementById("previewPrimaryColor") as HTMLInputElement;
  const previewSecondaryColor = document.getElementById("previewSecondaryColor") as HTMLInputElement;
  const swapColorsBtn = document.getElementById("swapColorsBtn") as HTMLButtonElement;
  const colorWarningBtn = document.getElementById("colorWarningBtn") as HTMLButtonElement;
  const colorWarningPopover = document.getElementById("colorWarningPopover") as HTMLDivElement;
  const colorWarningText = document.getElementById("colorWarningText") as HTMLParagraphElement;
  const colorPresetContainer = document.getElementById("colorPresetContainer") as HTMLDivElement;
  const selectedPresetLabel = document.getElementById("selectedPresetLabel");
  const hidePreviewBtn = document.getElementById("hidePreviewBtn") as HTMLButtonElement;
  const showPreviewBtn = document.getElementById("showPreviewBtn") as HTMLButtonElement;
  const floatPreviewBtn = document.getElementById("floatPreviewBtn") as HTMLButtonElement;
  const dockPreviewBtn = document.getElementById("dockPreviewBtn") as HTMLButtonElement;
  const previewPanel = document.querySelector<HTMLElement>(".preview-panel")!;
  const previewHeader = document.querySelector<HTMLElement>(".preview-header")!;
  const previewZoomInBtn = document.getElementById("previewZoomInBtn") as HTMLButtonElement;
  const previewZoomOutBtn = document.getElementById("previewZoomOutBtn") as HTMLButtonElement;
  const previewZoomValue = document.getElementById("previewZoomValue") as HTMLOutputElement;
  const copyPreviewImageBtn = document.getElementById("copyPreviewImageBtn") as HTMLButtonElement;
  const copyColorsBtn = document.getElementById("copyColorsBtn") as HTMLButtonElement;
  const favoriteColorsBtn = document.getElementById("favoriteColorsBtn") as HTMLButtonElement;
  const favoritesContainer = document.getElementById("favoritesContainer") as HTMLDivElement;
  const previewCanvasWrap = document.getElementById("previewCanvasWrap") as HTMLElement;

  // Map simulation
  const mapSimBtn = document.getElementById("mapSimBtn") as HTMLButtonElement;
  const mapPopover = document.getElementById("mapPopover") as HTMLDivElement;
  const mapSimToggle = document.getElementById("mapSimToggle") as HTMLInputElement;
  const mapList = document.getElementById("mapList") as HTMLDivElement;
  const mapPopoverNote = document.getElementById("mapPopoverNote") as HTMLParagraphElement;
  const mapTeamToggle = document.getElementById("mapShowTeamColors") as HTMLInputElement;
  const mapTeamColorsWrap = document.getElementById("mapTeamColors") as HTMLDivElement;
  const mapTeamColorsCanvas = document.getElementById("mapTeamColorsCanvas") as HTMLCanvasElement;

  // Submission
  const submitPatternBtn = document.getElementById("submitPatternBtn") as HTMLButtonElement;
  const submitPatternWrap = document.getElementById("submitPatternWrap") as HTMLElement;

  // Workspace zoom
  const zoomInBtn = document.getElementById("zoomInBtn") as HTMLButtonElement;
  const zoomOutBtn = document.getElementById("zoomOutBtn") as HTMLButtonElement;
  const resetViewBtn = document.getElementById("resetViewBtn") as HTMLButtonElement;
  const zoomValueEl = document.getElementById("zoomValue") as HTMLOutputElement;

  if (!colorPresetContainer) throw new Error("Missing #colorPresetContainer");
  const previewCtx = previewCanvas.getContext("2d");
  if (!previewCtx) throw new Error("2D context not supported");

  const teamColorWarning = initTeamColorWarning({
    button: colorWarningBtn,
    submitButton: submitPatternBtn,
    submitTrigger: submitPatternWrap,
    popover: colorWarningPopover,
    text: colorWarningText,
  });

  // ── Clipboard ─────────────────────────────────────────────────────────────
  const clipboard = createClipboardManager();

  // ── Canvas switcher state ─────────────────────────────────────────────────
  let isScrapActive = false;
  let workspaceRefresh = () => {};

  const switchCanvas = (scrap: boolean) => {
    isScrapActive = scrap;
    mainViewport.hidden = scrap;
    scrapViewport.hidden = !scrap;
    canvasTabMain.classList.toggle("selected", !scrap);
    canvasTabScrap.classList.toggle("selected", scrap);
    undoBtn.hidden = scrap;
    redoBtn.hidden = scrap;
    scrapUndoBtn.hidden = !scrap;
    scrapRedoBtn.hidden = !scrap;
    // The test canvas is a fixed 128×128 scratch pad — size controls are locked
    // while it is active and always show its fixed dimensions.
    const sizeControls = [
      tileWidthInput, tileWidthValue, tileWidthUpBtn, tileWidthDownBtn,
      tileHeightInput, tileHeightValue, tileHeightUpBtn, tileHeightDownBtn,
    ];
    sizeControls.forEach((c) => (c.disabled = scrap));
    if (scrap) {
      const w = scrapGrid.getTileWidth();
      const h = scrapGrid.getTileHeight();
      tileWidthInput.value = String(w);
      tileWidthValue.value = String(w);
      tileHeightInput.value = String(h);
      tileHeightValue.value = String(h);
    } else {
      const w = mainGrid.getTileWidth();
      const h = mainGrid.getTileHeight();
      tileWidthInput.value = String(w);
      tileWidthValue.value = String(w);
      tileHeightInput.value = String(h);
      tileHeightValue.value = String(h);
    }
    workspaceRefresh();
    updateOutput();
  };

  canvasTabMain.addEventListener("click", () => switchCanvas(false));
  canvasTabScrap.addEventListener("click", () => {
    switchCanvas(true);
    showScrapToast();
  });

  // ── Scrap (test) canvas first-use toast ───────────────────────────────────
  let scrapToastShown = false;
  const SCRAP_TOAST_DURATION = 6000;
  const showScrapToast = () => {
    if (scrapToastShown) return;
    scrapToastShown = true;
    showToast(
      "<strong>Test Canvas</strong> — a fixed 128×128 scratch pad. " +
        "Anything drawn here is temporary and won't be saved or affect the main canvas.",
      SCRAP_TOAST_DURATION
    );
  };

  const toolState = createToolState({ toolButtons, sizeSlider, sizeOutput, sizeGroup });
  const toolOptionsContainer = document.getElementById("toolOptions") as HTMLDivElement | null;
  if (toolOptionsContainer) {
    setupToolOptions({ container: toolOptionsContainer, toolState });
  }

  // ── Guide state ───────────────────────────────────────────────────────────
  let handleGuideChange = () => {};
  let refreshTileGhost = () => {};
  const guideState = setupGridGuides(
    document.getElementById("canvasControlsBar"),
    () => handleGuideChange()
  );

  // Pattern edits can fire far faster than the screen refreshes (one event per
  // cell hovered while dragging), so the output/preview refresh is coalesced to
  // at most once per animation frame.
  let outputFrame = 0;
  let requestOutputUpdate = () => {};

  // ── MAIN grid manager ─────────────────────────────────────────────────────
  const mainGrid = createGridManager({
    gridDiv,
    tileWidthInput,
    tileHeightInput,
    tileWidthValue,
    tileHeightValue,
    guideState,
    toolState,
    clipboard,
    onPatternChange: () => { if (!isScrapActive) requestOutputUpdate(); },
  });

  const mainDrawingTools = createDrawingTools({
    getTileWidth: mainGrid.getTileWidth,
    getTileHeight: mainGrid.getTileHeight,
    getShapeWrap: toolState.getShapeWrap,
    isCellActive: mainGrid.isCellActive,
    setCellActive: mainGrid.setCellActive,
  });
  mainGrid.setDrawingTools(mainDrawingTools);
  handleGuideChange = () => {
    // Refresh both canvases so guide/center toggles stay in sync on the main
    // and test canvases without resizing either one.
    mainGrid.refreshGuides();
    scrapGrid.refreshGuides();
    // Ruler strips can change the frame's layout; re-align the ghost repeat.
    refreshTileGhost();
  };

  // ── SCRAP grid manager ────────────────────────────────────────────────────
  // The test canvas is a fixed 128×128 scratch pad that ignores the shared
  // size inputs, so it is never adjusted by (or adjusts) the main canvas.
  const SCRAP_SIZE = 128;
  const scrapGrid = createGridManager({
    gridDiv: scrapGridDiv,
    tileWidthInput,
    tileHeightInput,
    tileWidthValue,
    tileHeightValue,
    guideState,
    toolState,
    clipboard,
    fixedWidth: SCRAP_SIZE,
    fixedHeight: SCRAP_SIZE,
    onPatternChange: () => { if (isScrapActive) requestOutputUpdate(); },
  });

  const scrapDrawingTools = createDrawingTools({
    getTileWidth: scrapGrid.getTileWidth,
    getTileHeight: scrapGrid.getTileHeight,
    getShapeWrap: toolState.getShapeWrap,
    isCellActive: scrapGrid.isCellActive,
    setCellActive: scrapGrid.setCellActive,
  });
  scrapGrid.setDrawingTools(scrapDrawingTools);

  // Helper — active grid
  const activeGrid = () => (isScrapActive ? scrapGrid : mainGrid);

  // ── Canvas footer readouts (cursor + pixel counts) ────────────────────────
  const canvasStatus = initCanvasStatus({
    grids: [
      {
        element: gridDiv,
        getSize: () => ({
          width: mainGrid.getTileWidth(),
          height: mainGrid.getTileHeight(),
        }),
      },
      {
        element: scrapGridDiv,
        getSize: () => ({
          width: scrapGrid.getTileWidth(),
          height: scrapGrid.getTileHeight(),
        }),
      },
    ],
    cursorX: document.getElementById("cursorXValue")!,
    cursorY: document.getElementById("cursorYValue")!,
    primaryCount: document.getElementById("primaryPixelCount")!,
    secondaryCount: document.getElementById("secondaryPixelCount")!,
  });

  // Warn when a secondary-heavy pattern could be confused with a team color.
  const updateTeamColorWarning = () => {
    teamColorWarning.update(
      activeGrid().getCurrentPattern(),
      previewSecondaryColor.value
    );
  };

  // ── Faded tiling around the canvas ────────────────────────────────────────
  // Shows the next tile(s) over faintly on the workspace background so the
  // pattern can be judged as a seamless repeat while drawing.
  const canvasWorkspace = document.getElementById("canvasWorkspace") as HTMLElement;
  const tileGhostCanvas = document.getElementById("tileGhost") as HTMLCanvasElement;
  const tileGhost = createTileGhostRenderer({
    canvas: tileGhostCanvas,
    workspace: canvasWorkspace,
    getGrid: () => ({
      element: isScrapActive ? scrapGridDiv : gridDiv,
      pattern: activeGrid().getCurrentPattern(),
    }),
  });

  if (typeof ResizeObserver !== "undefined") {
    new ResizeObserver(() => tileGhost.render()).observe(canvasWorkspace);
  }

  refreshTileGhost = () => tileGhost.render();

  // Re-tint the ghost when the light/dark theme changes.
  new MutationObserver(() => tileGhost.render()).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });

  // ── History managers ──────────────────────────────────────────────────────
  const mainHistory = createHistoryManager();
  // The test canvas can't be base64-encoded (128×128 exceeds the format's
  // height limit), so its history stores raw pattern matrices instead.
  const scrapHistory = createHistoryManager<number[][]>(
    200,
    (p) => p.map((row) => row.join("")).join("|")
  );
  let isApplyingHistory = false;

  const updateHistoryButtons = () => {
    undoBtn.disabled = !mainHistory.canUndo();
    redoBtn.disabled = !mainHistory.canRedo();
    scrapUndoBtn.disabled = !scrapHistory.canUndo();
    scrapRedoBtn.disabled = !scrapHistory.canRedo();
  };

  // ── Scale + output state ─────────────────────────────────────────────────
  // Scale tabs drive the pattern scale (encoded scale exponent 0-7)
  const scaleExponent = () => {
    const selected = document.querySelector<HTMLButtonElement>("#scaleTabs .ctrl-tab.selected");
    return selected ? parseInt(selected.dataset.scale ?? "0") : 0;
  };

  // ── Preview renderer ──────────────────────────────────────────────────────
  let simMapRef: {
    image: HTMLImageElement | null;
    mask: HTMLImageElement | null;
    width: number;
    height: number;
  } | null = null;
  let teamColorsRef: string[] | null = null;

  // Background shown behind the preview canvas. In simulate-map mode the
  // panel is the map's impassable/background colour (#3c3c3c), not the
  // pattern's primary colour, so zooming out never bleeds primary into view.
  const setPreviewWrapBackground = () => {
    if (!previewCanvasWrap) return;
    previewCanvasWrap.style.background = simMapRef ? "#3c3c3c" : previewPrimaryColor.value;
  };

  const renderPreview = createPreviewRenderer({
    canvas: previewCanvas,
    context: previewCtx,
    primaryColorInput: previewPrimaryColor,
    secondaryColorInput: previewSecondaryColor,
    canvasWrap: previewCanvasWrap,
    getZoom: () => previewZoom,
    getSimMap: () => simMapRef,
    getTeamColors: () => teamColorsRef,
  });

  // ── Preview zoom ──────────────────────────────────────────────────────────
  // Zoom is the displayed CSS px per tile cell (× the encoded pattern scale).
  // The renderer draws at device-pixel resolution, so every zoom level stays
  // pixel-exact — including 50% — on high-DPI displays.
  const PREVIEW_ZOOM_LEVELS = [0.5, 1, 2, 3, 4, 5];
  let previewZoomIndex = 1;
  let previewZoom = PREVIEW_ZOOM_LEVELS[previewZoomIndex];

  const updatePreviewZoomLabel = () => {
    previewZoomValue.textContent = `${Math.round(previewZoom * 100)}%`;
  };

  const setPreviewZoom = (index: number) => {
    previewZoomIndex = Math.max(
      0,
      Math.min(PREVIEW_ZOOM_LEVELS.length - 1, index)
    );
    previewZoom = PREVIEW_ZOOM_LEVELS[previewZoomIndex];
    updatePreviewZoomLabel();
    renderPreviewOnly();
  };

  previewZoomInBtn.addEventListener("click", () =>
    setPreviewZoom(previewZoomIndex + 1)
  );
  previewZoomOutBtn.addEventListener("click", () =>
    setPreviewZoom(previewZoomIndex - 1)
  );

  // ── Copy preview image ────────────────────────────────────────────────────
  // Copies the preview canvas exactly as displayed to the clipboard as a PNG.
  copyPreviewImageBtn.addEventListener("click", async () => {
    if (previewCanvas.width === 0 || previewCanvas.height === 0) return;
    try {
      const blob = await new Promise<Blob | null>((resolve) =>
        previewCanvas.toBlob(resolve, "image/png")
      );
      if (!blob) {
        showToast("Could not copy preview image.");
        return;
      }
      await navigator.clipboard.write([
        new ClipboardItem({ "image/png": blob }),
      ]);
      showToast("Preview image copied to clipboard.");
    } catch {
      showToast("Could not copy preview image.");
    }
  });

  // ── Output update ─────────────────────────────────────────────────────────
  const clonePattern = (pattern: number[][]) => pattern.map((row) => [...row]);

  // Last encoded main-canvas pattern. Colour-only changes (dragging the colour
  // picker) can reuse this instead of re-encoding the whole pattern on every
  // input event. Every pattern change goes through updateOutput(), which
  // refreshes this cache.
  let lastMainBase64: string | null = null;

  // Re-renders the preview bitmap only — no history/URL side effects. Safe to
  // call on panel resizes and zoom changes without polluting undo history.
  const renderPreviewOnly = () => {
    const grid = activeGrid();
    const pattern = grid.getCurrentPattern();
    updateTeamColorWarning();

    // Render straight from the pattern matrix — no base64 encode/decode round
    // trip. The encoded scale is passed through so the tile size still matches.
    renderPreview(pattern, isScrapActive, isScrapActive ? 0 : scaleExponent());

    if (previewCanvasWrap) {
      setPreviewWrapBackground();
    }
  };

  // Re-render whenever the preview panel is resized so the tile layout stays an
  // integer multiple of the pattern tile at the current zoom.
  if (typeof ResizeObserver !== "undefined" && previewCanvasWrap) {
    new ResizeObserver(() => {
      if (previewCanvasWrap.clientWidth > 0 && previewCanvasWrap.clientHeight > 0) {
        renderPreviewOnly();
      }
    }).observe(previewCanvasWrap);
  }

  let updateOutput = () => {};
  updateOutput = () => {
    const grid = activeGrid();
    const pattern = grid.getCurrentPattern();
    const primary = previewPrimaryColor.value;
    canvasStatus.updateCounts(pattern);
    updateTeamColorWarning();

    // Test canvas: render + record directly from the raw pattern. It can't be
    // base64-encoded (128×128 exceeds the format's height limit), so we skip
    // the URL hash and encoding entirely for it.
    if (isScrapActive) {
      renderPreview(pattern, true);
      if (previewCanvasWrap) {
        setPreviewWrapBackground();
      }
      if (!isApplyingHistory) scrapHistory.record(clonePattern(pattern));
      updateHistoryButtons();
      tileGhost.render();
      return;
    }

    const scale = scaleExponent();
    let base64: string;
    try {
      base64 = generatePatternBase64(pattern, grid.getTileWidth(), grid.getTileHeight(), scale);
    } catch {
      return;
    }
    lastMainBase64 = base64;

    const secondary = previewSecondaryColor.value;

    renderPreview(pattern, false, scale);
    if (previewCanvasWrap) {
      setPreviewWrapBackground();
    }

    // Update URL hash from MAIN canvas only
    const params = new URLSearchParams({
      primary: primary.replace("#", ""),
      secondary: secondary.replace("#", ""),
    });
    window.history.replaceState(null, "", `#${base64}?${params}`);
    if (!isApplyingHistory) mainHistory.record(base64);

    updateHistoryButtons();
    tileGhost.render();
  };

  // Coalesce the (potentially expensive) output refresh to one animation frame,
  // so a fast drag that delivers dozens of cell events between paints only
  // re-encodes and re-renders once.
  requestOutputUpdate = () => {
    if (outputFrame) return;
    outputFrame = window.requestAnimationFrame(() => {
      outputFrame = 0;
      updateOutput();
    });
  };

  // ── Colour-only updates ───────────────────────────────────────────────────
  // Dragging a native colour picker fires `input` many times per second. Coalesce
  // those events into at most one preview redraw every ~32ms, and delay the URL
  // rewrite until the user pauses. The pattern itself has not changed, so there
  // is no history entry to record.
  const COLOR_REDRAW_INTERVAL = 32;
  let colorUpdateTimer: number | null = null;
  let colorHashTimer: number | null = null;
  let lastColorRedraw = 0;

  const scheduleColorHashUpdate = () => {
    if (isScrapActive) return;
    if (colorHashTimer !== null) window.clearTimeout(colorHashTimer);
    colorHashTimer = window.setTimeout(() => {
      colorHashTimer = null;
      if (!lastMainBase64) return;
      const params = new URLSearchParams({
        primary: previewPrimaryColor.value.replace("#", ""),
        secondary: previewSecondaryColor.value.replace("#", ""),
      });
      window.history.replaceState(null, "", `#${lastMainBase64}?${params}`);
    }, 150);
  };

  const scheduleColorUpdate = () => {
    if (colorUpdateTimer !== null) return;
    // Map simulation recolours every land pixel, so give it a little more
    // headroom than the plain tiled preview.
    const interval = simMapRef ? 50 : COLOR_REDRAW_INTERVAL;
    const elapsed = performance.now() - lastColorRedraw;
    const wait = Math.max(0, interval - elapsed);
    colorUpdateTimer = window.setTimeout(() => {
      colorUpdateTimer = null;
      lastColorRedraw = performance.now();
      renderPreviewOnly();
      scheduleColorHashUpdate();
    }, wait);
  };

  // ── Undo / Redo ───────────────────────────────────────────────────────────
  const applyMainHistoryState = (base64: string) => {
    let decoded;
    try { decoded = decodePatternBase64(base64); } catch { return; }
    const { pattern, tileWidth, tileHeight, scale } = decoded;
    tileWidthInput.value = tileWidth.toString();
    tileWidthValue.value = tileWidthInput.value;
    tileHeightInput.value = tileHeight.toString();
    tileHeightValue.value = tileHeightInput.value;
    // Update scale tabs
    setScale(scale);
    // Keep the current selection across undo/redo. Copy, cut and the explicit
    // Deselect action still clear it; cells that no longer fit the restored
    // canvas are dropped.
    const selection = new Set(mainGrid.getActiveSelection());
    isApplyingHistory = true;
    mainGrid.generateGrid(pattern);
    mainGrid.restoreSelection(selection);
    isApplyingHistory = false;
  };

  const applyScrapHistoryState = (pattern: number[][]) => {
    const selection = new Set(scrapGrid.getActiveSelection());
    isApplyingHistory = true;
    scrapGrid.generateGrid(pattern);
    scrapGrid.restoreSelection(selection);
    isApplyingHistory = false;
  };

  const handleUndo = () => {
    if (isScrapActive) {
      const s = scrapHistory.undo();
      if (s) applyScrapHistoryState(s);
    } else {
      const s = mainHistory.undo();
      if (s) applyMainHistoryState(s);
    }
  };
  const handleRedo = () => {
    if (isScrapActive) {
      const s = scrapHistory.redo();
      if (s) applyScrapHistoryState(s);
    } else {
      const s = mainHistory.redo();
      if (s) applyMainHistoryState(s);
    }
  };

  undoBtn.addEventListener("click", handleUndo);
  redoBtn.addEventListener("click", handleRedo);
  scrapUndoBtn.addEventListener("click", handleUndo);
  scrapRedoBtn.addEventListener("click", handleRedo);

  // ── Canvas size steppers ──────────────────────────────────────────────────
  const clampW = (v: number) => Math.max(2, Math.min(128, v));
  const clampH = (v: number) => Math.max(2, Math.min(64, v));

  const makeStepper = (
    btnUp: HTMLButtonElement,
    btnDown: HTMLButtonElement,
    input: HTMLInputElement,
    valueLabel: HTMLInputElement,
    clamp: (v: number) => number
  ) => {
    const update = (delta: number) => {
      const v = clamp((parseInt(input.value) || 2) + delta);
      input.value = String(v);
      valueLabel.value = String(v);
      activeGrid().generateGrid();
    };
    btnUp.addEventListener("click", () => update(1));
    btnDown.addEventListener("click", () => update(-1));
    valueLabel.addEventListener("change", () => update(0));
  };

  makeStepper(tileWidthUpBtn, tileWidthDownBtn, tileWidthInput, tileWidthValue, clampW);
  makeStepper(tileHeightUpBtn, tileHeightDownBtn, tileHeightInput, tileHeightValue, clampH);

  // ── Scale tabs ────────────────────────────────────────────────────────────
  scaleTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      setScale(parseInt(tab.dataset.scale ?? "0"));
      updateOutput();
    });
  });

  // ── Invert / Clear ───────────────────────────────────────────────────────
  invertBtn.addEventListener("click", () => activeGrid().invertGrid());
  clearBtn.addEventListener("click", () => activeGrid().clearGrid());

  // ── Shift / Rotate / Flip buttons ─────────────────────────────────────────
  shiftUpBtn.addEventListener("click", () => activeGrid().shiftDir(0, -1));
  shiftDownBtn.addEventListener("click", () => activeGrid().shiftDir(0, 1));
  shiftLeftBtn.addEventListener("click", () => activeGrid().shiftDir(-1, 0));
  shiftRightBtn.addEventListener("click", () => activeGrid().shiftDir(1, 0));
  rotateLeftBtn.addEventListener("click", () => activeGrid().rotateDir("left"));
  rotateRightBtn.addEventListener("click", () => activeGrid().rotateDir("right"));
  flipHBtn.addEventListener("click", () => activeGrid().flipDir("h"));
  flipVBtn.addEventListener("click", () => activeGrid().flipDir("v"));
  deselectBtn.addEventListener("click", () => {
    activeGrid().clearSelection();
    toolState.restoreTool();
  });

  // Enable/disable transform buttons based on selection
  const updateTransformButtons = () => {
    const hasSel = activeGrid().hasSelection();
    [shiftUpBtn, shiftDownBtn, shiftLeftBtn, shiftRightBtn, rotateLeftBtn, rotateRightBtn, flipHBtn, flipVBtn]
      .forEach((btn) => (btn.disabled = !hasSel));
    deselectBtn.disabled = !hasSel;
    deselectBtn.classList.toggle("selected", hasSel);
    deselectBtn.setAttribute("aria-pressed", String(hasSel));
  };
  // Poll selection state (simple approach — could be event-driven)
  setInterval(updateTransformButtons, 200);

  // ── Cut / Copy / Paste ─────────────────────────────────────────────────────
  let prePasteTool: import("./app/toolState.js").ToolKind | null = null;

  // Enter paste mode from the button or the keyboard shortcut. Re-pressing it
  // while already pasting must not replace the tool to restore afterwards.
  const startPaste = () => {
    if (!clipboard.hasContent() || toolState.getCurrentTool() === "paste") return;
    prePasteTool = toolState.getCurrentTool();
    toolState.selectTool("paste");
  };

  cutBtn.addEventListener("click", () => {
    activeGrid().cutSelection(clipboard);
  });
  copyBtn.addEventListener("click", () => {
    activeGrid().copySelection(clipboard);
  });
  pasteBtn.addEventListener("click", startPaste);

  // When the paste tool is active the next grid click pastes and then switches
  // back to the previous tool. Keep the armed listener so it can be removed if
  // the user picks a different tool first — otherwise that new tool's first
  // click would both draw and paste.
  let armedPasteClick: {
    element: HTMLElement;
    handler: (e: MouseEvent) => void;
  } | null = null;

  const disarmPasteClick = () => {
    if (!armedPasteClick) return;
    armedPasteClick.element.removeEventListener("click", armedPasteClick.handler);
    armedPasteClick = null;
  };

  const armPasteClick = () => {
    disarmPasteClick();
    const grid = activeGrid();
    const gridEl = isScrapActive ? scrapGridDiv : gridDiv;

    const onGridClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.classList.contains("cell")) return;
      const x = parseInt(target.dataset.x ?? "0");
      const y = parseInt(target.dataset.y ?? "0");
      const restoreTool = prePasteTool || "selectArea";
      disarmPasteClick();
      grid.paste(x, y, clipboard);
      // Switch back to previous tool after single paste
      toolState.selectTool(restoreTool);
      prePasteTool = null;
    };
    armedPasteClick = { element: gridEl, handler: onGridClick };
    gridEl.addEventListener("click", onGridClick);
  };

  toolState.subscribeToToolChanges((tool) => {
    disarmPasteClick();
    const pasteActive = tool === "paste";
    // Paste is a tool mode, so mirror it on the Paste toolbar button even
    // though that button is not one of the data-tool buttons.
    pasteBtn.classList.toggle("selected", pasteActive);
    pasteBtn.setAttribute("aria-pressed", String(pasteActive));
    if (pasteActive) {
      armPasteClick();
    } else {
      prePasteTool = null;
    }
  });

  // ── Export / Import tab toggle ────────────────────────────────────────────
  const switchExportImport = (mode: "export" | "import") => {
    exportPanel.hidden = mode !== "export";
    importPanel.hidden = mode !== "import";
    exportTabBtn.classList.toggle("selected", mode === "export");
    importTabBtn.classList.toggle("selected", mode === "import");
  };
  exportTabBtn.addEventListener("click", () => switchExportImport("export"));
  importTabBtn.addEventListener("click", () => switchExportImport("import"));
  switchExportImport("export");

  // ── Copy buttons ─────────────────────────────────────────────────────────
  const getOutputBase64 = () => {
    const pattern = mainGrid.getCurrentPattern();
    return generatePatternBase64(pattern, mainGrid.getTileWidth(), mainGrid.getTileHeight(), scaleExponent());
  };

  copyPatternBtn.addEventListener("click", () => {
    copyText(getOutputBase64());
    showToast("Pattern code (Base64) copied to clipboard.");
  });
  copyDevStorageBtn.addEventListener("click", () => {
    const b64 = getOutputBase64();
    copyText(buildDevStorageOutput(b64, previewPrimaryColor.value, previewSecondaryColor.value));
    showToast("Dev LocalStorage string copied to clipboard.");
  });
  copyPreviewBtn.addEventListener("click", () => {
    const b64 = getOutputBase64();
    const link = buildPreviewLink(window.location.href, b64, previewPrimaryColor.value, previewSecondaryColor.value);
    copyText(link);
    showToast("Preview link copied to clipboard.");
  });

  // ── Import ────────────────────────────────────────────────────────────────
  const clearBase64Btn = document.getElementById("clearBase64Btn") as HTMLButtonElement;
  const syncBase64ClearButton = () => {
    clearBase64Btn.hidden = base64Input.value.length === 0;
  };
  base64Input.addEventListener("input", syncBase64ClearButton);
  clearBase64Btn.addEventListener("click", () => {
    base64Input.value = "";
    syncBase64ClearButton();
    base64Input.focus();
  });
  syncBase64ClearButton();

  const loadFromBase64 = createPatternLoader({
    base64Input,
    tileWidthInput,
    tileHeightInput,
    tileWidthValue,
    tileHeightValue,
    onPatternLoaded: (pattern, scale) => {
      setScale(scale);
      mainGrid.generateGrid(pattern);
    },
  });
  loadBtn.addEventListener("click", loadFromBase64);

  // ── Colors ───────────────────────────────────────────────────────────────
  // (Color presets initialization is deferred until URL hash parsing is complete)


  // ── Preview panel collapse ────────────────────────────────────────────────
  const collapsePreview = () => {
    previewPanel.classList.add("collapsed");
    document.querySelector(".editor-shell")?.classList.add("preview-collapsed");
    showPreviewBtn.hidden = false;
    document.getElementById("previewResizeHandle")!.hidden = true;
  };

  const expandPreview = () => {
    previewPanel.classList.remove("collapsed");
    document.querySelector(".editor-shell")?.classList.remove("preview-collapsed");
    showPreviewBtn.hidden = true;
    document.getElementById("previewResizeHandle")!.hidden = false;
  };

  hidePreviewBtn.addEventListener("click", collapsePreview);
  showPreviewBtn.addEventListener("click", expandPreview);
  showPreviewBtn.hidden = true;

  // Float / dock preview
  let floatingPtr: number | null = null;
  let fStartX = 0, fStartY = 0, fLeft = 0, fTop = 0;

  const floatingResizeBtn = document.getElementById("floatingResizeBtn") as HTMLButtonElement;

  // Persisted floating preview state
  const FLOAT_STATE_KEY = "floating-preview-state";
  type FloatState = { left: number; top: number; width: number; height: number } | null;
  let savedFloatState: FloatState = null;

  const loadFloatState = (): FloatState => {
    try {
      const raw = localStorage.getItem(FLOAT_STATE_KEY);
      if (raw) return JSON.parse(raw) as FloatState;
    } catch { /* ignore */ }
    return null;
  };

  const saveFloatState = () => {
    const rect = previewPanel.getBoundingClientRect();
    // Enforce minimum constraints when saving
    const width = Math.max(MIN_WIDTH, Math.round(rect.width));
    const height = Math.max(MIN_HEIGHT, Math.round(rect.height));
    const state = {
      left: Math.round(rect.left),
      top: Math.round(rect.top),
      width,
      height,
    };
    localStorage.setItem(FLOAT_STATE_KEY, JSON.stringify(state));
    savedFloatState = state;
  };

  const applyFloatState = (state: FloatState) => {
    if (!state) return;
    // Enforce minimum size constraints
    const width = Math.max(MIN_WIDTH, state.width);
    const height = Math.max(MIN_HEIGHT, state.height);
    previewPanel.style.left = `${state.left}px`;
    previewPanel.style.top = `${state.top}px`;
    previewPanel.style.width = `${width}px`;
    previewPanel.style.height = `${height}px`;
    // Clear bottom/right since we're using explicit positioning
    previewPanel.style.bottom = "";
    previewPanel.style.right = "";
  };

  // Minimum size constraints
  const MIN_WIDTH = 260;
  const MIN_HEIGHT = 380;
  // No maximum - can resize freely

  const clampPosition = (left: number, top: number, width: number, height: number) => {
    const maxL = window.innerWidth - width - 8;
    const maxT = window.innerHeight - height - 8;
    return {
      left: Math.max(8, Math.min(maxL, left)),
      top: Math.max(8, Math.min(maxT, top)),
    };
  };

  floatPreviewBtn.addEventListener("click", () => {
    collapsePreview();
    previewPanel.classList.add("floating");
    document.querySelector(".editor-shell")?.classList.add("preview-floating");
    dockPreviewBtn.hidden = false;
    floatPreviewBtn.hidden = true;
    hidePreviewBtn.hidden = true;
    showPreviewBtn.hidden = true;
    floatingResizeBtn.hidden = false;
    floatingResizeBtn.style.cursor = "nwse-resize";

    // Restore saved position/size or use defaults
    savedFloatState = loadFloatState();
    if (savedFloatState) {
      applyFloatState(savedFloatState);
    } else {
      // Default: bottom-right anchored with min width and min height
      previewPanel.style.left = "";
      previewPanel.style.top = "";
      previewPanel.style.width = `${MIN_WIDTH}px`;
      previewPanel.style.height = `${MIN_HEIGHT}px`;
    }
  });
  
  let rPtr: number | null = null;
  let rStartW = 0, rStartH = 0, rStartX = 0, rStartY = 0;
  let rStartL = 0, rStartT = 0;
  
  floatingResizeBtn.addEventListener("pointerdown", (ev) => {
    ev.preventDefault();
    ev.stopImmediatePropagation();
    rPtr = ev.pointerId;
    floatingResizeBtn.setPointerCapture(ev.pointerId);
    rStartW = previewPanel.offsetWidth;
    rStartH = previewPanel.offsetHeight;
    rStartX = ev.clientX;
    rStartY = ev.clientY;
    // Get current position (works whether using left/top or bottom/right)
    const rect = previewPanel.getBoundingClientRect();
    rStartL = rect.left;
    rStartT = rect.top;
    // Switch to explicit left/top positioning for consistent resize behavior
    previewPanel.style.left = `${rStartL}px`;
    previewPanel.style.top = `${rStartT}px`;
    previewPanel.style.bottom = "";
    previewPanel.style.right = "";
  });
  
  floatingResizeBtn.addEventListener("pointermove", (ev) => {
    if (rPtr !== ev.pointerId) return;
    const dx = ev.clientX - rStartX;
    const dy = ev.clientY - rStartY;
    // Resize handle is at top-left (in header), so:
    // - Moving mouse left (negative dx) increases width, moves left edge left
    // - Moving mouse up (negative dy) increases height, moves top edge up
    // Both width and height can be resized freely with minimums
    const w = Math.max(MIN_WIDTH, rStartW - dx);
    const h = Math.max(MIN_HEIGHT, rStartH - dy);
    const dw = w - rStartW;
    const dh = h - rStartH;
    
    const newLeft = rStartL - dw;
    const newTop = rStartT - dh;
    const clamped = clampPosition(newLeft, newTop, w, h);
    
    previewPanel.style.left = `${clamped.left}px`;
    previewPanel.style.top = `${clamped.top}px`;
    previewPanel.style.width = `${w}px`;
    previewPanel.style.height = `${h}px`;
  });
  
  ["pointerup", "pointercancel"].forEach(evt =>
    floatingResizeBtn.addEventListener(evt, (ev) => {
      if (rPtr !== (ev as PointerEvent).pointerId) return;
      rPtr = null;
      floatingResizeBtn.releasePointerCapture((ev as PointerEvent).pointerId);
      saveFloatState();
    })
  );

  dockPreviewBtn.addEventListener("click", () => {
    expandPreview();
    previewPanel.classList.remove("floating");
    document.querySelector(".editor-shell")?.classList.remove("preview-floating");
    previewPanel.style.left = "";
    previewPanel.style.top = "";
    previewPanel.style.bottom = "";
    previewPanel.style.right = "";
    previewPanel.style.width = "";
    previewPanel.style.height = "";
    dockPreviewBtn.hidden = true;
    floatPreviewBtn.hidden = false;
    hidePreviewBtn.hidden = false;
    floatingResizeBtn.hidden = true;
  });
  dockPreviewBtn.hidden = true;

  previewHeader.addEventListener("pointerdown", (e) => {
    if (!previewPanel.classList.contains("floating")) return;
    // Use composedPath to check if the click originated from a button (including shadow DOM)
    const path = e.composedPath();
    if (path.some((el) => el instanceof HTMLButtonElement)) return;
    e.preventDefault();
    floatingPtr = e.pointerId;
    const rect = previewPanel.getBoundingClientRect();
    fStartX = e.clientX; fStartY = e.clientY;
    fLeft = rect.left; fTop = rect.top;
    previewHeader.setPointerCapture(e.pointerId);
  });
  previewHeader.addEventListener("pointermove", (e) => {
    if (floatingPtr !== e.pointerId) return;
    const newLeft = fLeft + e.clientX - fStartX;
    const newTop = fTop + e.clientY - fStartY;
    const clamped = clampPosition(newLeft, newTop, previewPanel.offsetWidth, previewPanel.offsetHeight);
    previewPanel.style.left = `${clamped.left}px`;
    previewPanel.style.top = `${clamped.top}px`;
    // Ensure we're using explicit positioning
    previewPanel.style.bottom = "";
    previewPanel.style.right = "";
  });
  

  ["pointerup", "pointercancel"].forEach(ev =>
    previewHeader.addEventListener(ev, (e) => {
      if (floatingPtr !== (e as PointerEvent).pointerId) return;
      floatingPtr = null;
      previewHeader.releasePointerCapture((e as PointerEvent).pointerId);
      saveFloatState();
    })
  );

  // ── Workspace (zoom/pan) controls ─────────────────────────────────────────
  // Each canvas keeps its own zoom/pan state and is controlled independently.
  workspaceRefresh = initWorkspaceControls({
    workspace: canvasWorkspace,
    viewports: [
      { element: mainViewport, isActive: () => !isScrapActive },
      { element: scrapViewport, isActive: () => isScrapActive },
    ],
    zoomInButton: zoomInBtn,
    zoomOutButton: zoomOutBtn,
    resetButton: resetViewBtn,
    zoomValue: zoomValueEl,
    onChange: () => tileGhost.render(),
    onShiftArrow: (dx, dy) => {
      const grid = activeGrid();
      if (!grid.hasSelection()) return false;
      grid.shiftDir(dx, dy);
      return true;
    },
    onAdjustSize: (delta) => toolState.adjustCurrentSize(delta),
  }).refresh;

  // ── Info Modal ────────────────────────────────────────────────────────────
  initInfoModal();

  // ── Pane resize ────────────────────────────────────────────────────────────
  initPaneResizeControls({
    workspaceSplit: document.querySelector(".workspace-split") as HTMLElement,
    previewHandle: document.getElementById("previewResizeHandle")!,
  });

  // ── Map simulation ─────────────────────────────────────────────────────────
  initMapSimulation({
    button: mapSimBtn,
    popover: mapPopover,
    toggle: mapSimToggle,
    list: mapList,
    note: mapPopoverNote,
    teamToggle: mapTeamToggle,
    onChange: (sim) => {
      simMapRef = sim.enabled && sim.meta
        ? { image: sim.image, mask: sim.mask, width: sim.meta.width, height: sim.meta.height }
        : null;
      teamColorsRef = sim.teamColors ? TEAM_COLOR_HEXES : null;
      renderPreviewOnly();
    },
  });

  // ── Image import overlay ──────────────────────────────────────────────────
  initImageImportOverlay({
    onApply: (pattern, size) => {
      tileWidthInput.value = size.width.toString();
      tileHeightInput.value = size.height.toString();
      tileWidthValue.value = tileWidthInput.value;
      tileHeightValue.value = tileHeightInput.value;
      mainGrid.generateGrid(pattern);
    },
  });

  // ── Keyboard shortcuts ─────────────────────────────────────────────────────
  setupHistoryShortcuts({
    onUndo: handleUndo,
    onRedo: handleRedo,
    onDeselect: () => {
      activeGrid().clearSelection();
      toolState.restoreTool();
    },
    onSelectAll: () => activeGrid().selectAll(),
    onClearSelection: () => {
      if (activeGrid().hasSelection()) {
        activeGrid().clearGrid();
      }
    },
    onInvert: () => activeGrid().invertGrid(),
    onInvertSelection: () => activeGrid().invertSelection(),
    onCopy: () => activeGrid().copySelection(clipboard),
    onCut: () => activeGrid().cutSelection(clipboard),
    onPaste: startPaste,
  });

  // ── Submission ────────────────────────────────────────────────────────────
  submitPatternBtn.addEventListener("click", () => {
    const b64 = getOutputBase64();
    const submitUrl = new URL("https://dashboard.openfront.io/submit");
    submitUrl.searchParams.set("pattern", b64);
    window.open(submitUrl.toString(), "_blank");
  });

  // ── URL hash load + initial state ─────────────────────────────────────────
  const normalizeHex = (v: string | null) => {
    if (!v) return null;
    const c = v.trim().replace(/^#/, "");
    if (!/^[0-9a-fA-F]{6}$/.test(c)) return null;
    return `#${c.toLowerCase()}`;
  };

  const hashValue = window.location.hash.startsWith("#")
    ? window.location.hash.slice(1)
    : "";

  let initialColors: { primary: string; secondary: string } | null = null;
  if (hashValue) {
    const [patternPart, queryPart] = hashValue.split("?");
    if (patternPart) {
      base64Input.value = patternPart;
      syncBase64ClearButton();
      setTimeout(() => {
        // Auto-loaded from the URL: leave the import field clean so it does not
        // look like the user pasted something themselves.
        if (loadFromBase64()) {
          base64Input.value = "";
          syncBase64ClearButton();
        }
      }, 0);
    }
    if (queryPart) {
      const params = new URLSearchParams(queryPart);
      const primary = normalizeHex(params.get("primary")) ?? normalizeHex(params.get("p"));
      const secondary = normalizeHex(params.get("secondary")) ?? normalizeHex(params.get("s"));
      if (primary || secondary) {
        initialColors = {
          primary: primary ?? previewPrimaryColor.value,
          secondary: secondary ?? previewSecondaryColor.value,
        };
      }
    }
  }

  // Re-init color presets with initialColors
  const colorPresetControls = initColorPresetControls({
    container: colorPresetContainer,
    primaryColorInput: previewPrimaryColor,
    secondaryColorInput: previewSecondaryColor,
    selectedLabel: selectedPresetLabel,
    favoriteButton: favoriteColorsBtn,
    favoritesContainer,
    initialColors,
    onChange: scheduleColorUpdate,
  });

  swapColorsBtn.addEventListener("click", () => {
    const p = previewPrimaryColor.value;
    previewPrimaryColor.value = previewSecondaryColor.value;
    previewSecondaryColor.value = p;
    colorPresetControls.setCustomSelection();
    scheduleColorUpdate();
  });

  copyColorsBtn.addEventListener("click", () => {
    const primary = previewPrimaryColor.value.replace("#", "");
    const secondary = previewSecondaryColor.value.replace("#", "");
    const presetName = colorPresetControls.getCurrentPreset();
    let text = `primary=${primary}&secondary=${secondary}`;
    if (presetName) {
      text += ` (${presetName})`;
    }
    copyText(text);
  });

  // Colour inputs are already wired inside colorPresets.ts (setCustomSelection
  // + onChange), so no duplicate listeners are needed here.

  // ── Initial grid + scrap grid ─────────────────────────────────────────────
  mainGrid.generateGrid();
  scrapGrid.generateGrid();
  switchCanvas(false);
  updateTransformButtons();
});
