(function(el, x) {
  "use strict";

  const payload = x.browserData;
  const genes = payload.genes;
  const state = {
    view: "dteg",
    plot: "volcano",
    region: payload.regions.includes("elongating")
      ? "elongating" : payload.regions[0],
    pathwayMethod: "gsea",
    pathwayDatabase: "all",
    pathwayDirection: "both",
    groups: [],
    exclusions: [],
    // Gene indices clicked for a permanent on-plot label.
    labels: new Set()
  };
  const MARKER = payload.version;
  const SEARCH_RESULT_LIMIT = 50;
  const LABEL_LIMIT = 250;
  // Select this many significant genes per effect direction.
  const LABEL_TOP_N = 15;

  document.body.classList.add("deseq-browser-page");
  el.classList.add("deseq-browser-plot");
  el.dataset.browserVersion = MARKER;

  const make = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };

  const shell = make("main", "browser-shell");
  const header = make("header", "browser-header");
  const eyebrow = make("div", "browser-eyebrow", "DESeq2 · differential analysis");
  const title = make("h1", "browser-title", payload.meta.contrast_id);
  const metadata = make("div", "browser-metadata");
  metadata.innerHTML = [
    `<span>${escapeHtml(payload.meta.experiment)}</span>`,
    `<span>${escapeHtml(payload.meta.stage)}</span>`,
    `<span>${escapeHtml(payload.meta.contrast_group)}</span>`,
    `<code>${escapeHtml(payload.meta.effect_formula)}</code>`
  ].join("");
  header.append(eyebrow, title, metadata);

  const controls = make("section", "browser-controls");
  const content = make("div", "browser-content");
  const pathwayPanel = make("aside", "pathway-panel");
  const pathwayHeader = make("header", "pathway-header");
  const pathwayHeading = make("div", "pathway-heading");
  const pathwayEyebrow = make("div", "pathway-eyebrow", "Enrichment");
  const pathwayTitle = make("h2", "pathway-title", "Pathway signals");
  const pathwayContext = make("div", "pathway-context");
  const pathwayControls = make("div", "pathway-controls");
  const pathwayList = make("div", "pathway-list");
  pathwayHeading.append(pathwayEyebrow, pathwayTitle, pathwayContext);
  pathwayHeader.append(pathwayHeading);
  pathwayPanel.append(pathwayHeader, pathwayControls, pathwayList);

  const pathwayStatus = payload.pathways.status;
  const statusBanner = make("div", "pathway-status-banner");
  statusBanner.textContent =
    `Pathway results incomplete · ${pathwayStatus.resolved}/` +
    `${pathwayStatus.expected} branches resolved · ${pathwayStatus.failed} failed`;
  const chartFrame = make("section", "browser-chart-frame");
  const chartHeader = make("div", "chart-header");
  const chartContext = make("div", "chart-context");
  const chartTitle = make("h2", "chart-title");
  const chartDetail = make("div", "chart-detail");
  chartContext.append(chartTitle, chartDetail);
  const selectionStatus = make("button", "selection-status group-manager-trigger");
  selectionStatus.type = "button";
  selectionStatus.setAttribute("aria-haspopup", "dialog");
  selectionStatus.setAttribute("aria-expanded", "false");
  const selectionStatusText = make("span", "selection-status-text", "Selections");
  const selectionCog = make("span", "selection-cog");
  selectionCog.setAttribute("aria-hidden", "true");
  selectionCog.innerHTML = [
    '<svg viewBox="0 0 256 256" width="16" height="16" fill="none"',
    ' stroke="currentColor" stroke-width="16" stroke-linecap="round"',
    ' stroke-linejoin="round"><circle cx="128" cy="128" r="40"/>',
    '<path d="M216 130v-4l22-17-20-35-27 11a88 88 0 0 0-4-3l-4-29h-40l-4 29',
    'a88 88 0 0 0-4 3l-27-11-20 35 22 17v4l-22 17 20 35 27-11 4 3',
    '4 29h40l4-29 4-3 27 11 20-35-22-17Z"/></svg>'
  ].join("");
  selectionStatus.append(selectionStatusText, selectionCog);
  const exportControl = make("div", "chart-export");
  exportControl.append(make("span", "chart-export-label", "Export"));
  const exportButtons = new Map();
  [
    { format: "svg", label: "SVG",
      title: "Vector SVG · opens in Illustrator or Inkscape" },
    { format: "png", label: "PNG",
      title: "Raster PNG at 3x the on-screen size" }
  ].forEach((item) => {
    const button = make("button", "chart-export-button", item.label);
    button.type = "button";
    button.title = item.title;
    button.addEventListener("click", () => exportFigure(item.format));
    exportButtons.set(item.format, button);
    exportControl.append(button);
  });
  const labelStatus = make("div", "chart-labels");
  const labelStatusText = make("span", "chart-labels-text");
  const labelTop = make("button", "chart-labels-action", `Top ${LABEL_TOP_N}`);
  labelTop.type = "button";
  labelTop.title =
    `Label the ${LABEL_TOP_N} most significant genes per direction, ` +
    "the same genes the static figures label";
  labelTop.addEventListener("click", labelTopHits);
  const labelClear = make("button", "chart-labels-action", "Clear");
  labelClear.type = "button";
  labelClear.title = "Remove every gene label";
  labelClear.addEventListener("click", () => {
    state.labels.clear();
    resetLabelOffsets();
    renderLabels();
    renderLabelStatus();
  });
  labelStatus.append(labelStatusText, labelTop, labelClear);
  const chartActions = make("div", "chart-actions");
  chartActions.append(labelStatus, exportControl, selectionStatus);
  chartHeader.append(chartContext, chartActions);

  const parent = el.parentNode;
  parent.insertBefore(shell, el);
  shell.append(header);
  if (pathwayStatus.partial) shell.append(statusBanner);
  shell.append(controls, content);
  content.append(chartFrame, pathwayPanel);
  chartFrame.append(chartHeader, el);

  const curatedSets = genes.curated.map(splitSet);
  const goSets = genes.go_ids.map(splitSet);
  const pathwaySets = new Map();
  let currentRows = [];
  let visibleRows = [];
  let lastFigure = null;
  let openPicker = null;
  let groupSequence = 0;
  let groupDraft = null;
  let openColorGroupId = null;
  let dragPayload = null;

  function escapeHtml(value) {
    return String(value === null || value === undefined ? "" : value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;");
  }

  function splitSet(value) {
    if (!value) return new Set();
    return new Set(String(value).split("|").filter(Boolean));
  }

  function finite(value) {
    return typeof value === "number" && Number.isFinite(value);
  }

  function numberValue(value) {
    if (!finite(value)) return "NA";
    return Math.abs(value) >= 1000 || (Math.abs(value) > 0 && Math.abs(value) < 0.001)
      ? value.toExponential(3)
      : value.toFixed(3);
  }

  function pValue(value) {
    return finite(value) ? value.toExponential(3) : "NA";
  }

  function statAt(stats, key, row) {
    return stats[key][row];
  }

  function statHover(label, stats, row) {
    const lines = [
      `<b>${label} base mean:</b> ${numberValue(statAt(stats, "base_mean", row))}`,
      `<b>${label} raw LFC:</b> ${numberValue(statAt(stats, "lfc", row))}`,
      `<b>${label} LFC SE:</b> ${numberValue(statAt(stats, "lfc_se", row))}`,
      `<b>${label} Wald statistic:</b> ${numberValue(statAt(stats, "stat", row))}`,
      `<b>${label} p-value:</b> ${pValue(statAt(stats, "pvalue", row))}`,
      `<b>${label} padj:</b> ${pValue(statAt(stats, "padj", row))}`,
    ];
    if (finite(statAt(stats, "shrunk_lfc", row))) {
      lines.splice(2, 0,
        `<b>${label} shrunken LFC:</b> ` +
        `${numberValue(statAt(stats, "shrunk_lfc", row))}`
      );
      lines.splice(4, 0,
        `<b>${label} shrunken SE:</b> ${numberValue(statAt(stats, "shrunk_se", row))}`
      );
    }
    lines.push(
      `<b>${label} FDR significant:</b> ` +
      `${statAt(stats, "significant", row) === true ? "yes" : "no"}`,
      `<b>${label} FDR + effect-size hit:</b> ` +
      `${statAt(stats, "hit", row) === true ? "yes" : "no"}`
    );
    if (statAt(stats, "tested", row) !== true) {
      lines.push(
        `<b>${label} tested:</b> no (` +
        `${escapeHtml(statAt(stats, "not_tested_reason", row) || "filtered")})`
      );
    }
    return lines;
  }

  function annotationHover(geneIndex) {
    const symbol = genes.symbol[geneIndex] || genes.tx_id[geneIndex];
    const lines = [
      `<b>Gene:</b> ${escapeHtml(symbol)}`,
      `<b>Gene ID:</b> ${escapeHtml(genes.gene_id[geneIndex])}`,
      `<b>Transcript:</b> ${escapeHtml(genes.tx_id[geneIndex])}`,
      `<b>Feature:</b> ${escapeHtml(genes.feature_type[geneIndex])}`,
      `<b>Biotype:</b> ${escapeHtml(genes.biotype[geneIndex])}`,
      "",
      `<b>Description:</b> ${escapeHtml(genes.description[geneIndex] || "Unavailable")}`,
      `<b>GO BP:</b> ${escapeHtml(genes.go_bp[geneIndex] || "None")}`,
      `<b>GO CC:</b> ${escapeHtml(genes.go_cc[geneIndex] || "None")}`,
      `<b>GO MF:</b> ${escapeHtml(genes.go_mf[geneIndex] || "None")}`,
      `<b>KEGG:</b> ${escapeHtml(genes.kegg[geneIndex] || "None")}`
    ];
    return lines;
  }

  function dteRegulationMap() {
    const dte = payload.dte[state.region];
    const map = new Map();
    dte.i.forEach((geneIndex, row) => map.set(geneIndex, dte.regulation[row]));
    return map;
  }

  function optionMembership(option, geneIndex, regulationMap) {
    if (!option) return false;
    if (option.type === "curated") return curatedSets[geneIndex].has(option.value);
    if (option.type === "go") return goSets[geneIndex].has(option.value);
    if (option.type === "feature") return genes.feature_type[geneIndex] === option.value;
    if (option.type === "gene") return genes.tx_id[geneIndex] === option.value;
    if (option.type === "pathway") {
      return pathwaySets.get(option.value).has(geneIndex);
    }
    if (option.type === "regulation") {
      return regulationMap.get(geneIndex) === option.value;
    }
    return false;
  }

  function columnOptions(columns, type) {
    if (!columns || !columns.group) return [];
    return columns.group.map((value, index) => ({
      type,
      value,
      label: columns.label[index],
      color: columns.color[index],
      count: columns.count ? columns.count[index] : null,
      detail: type === "curated" ? "Curated gene group" : "DTE regulation"
    }));
  }

  function goOptions() {
    const columns = payload.options.go;
    return columns.go_id.map((value, index) => ({
      type: "go",
      value,
      label: columns.label[index],
      term: columns.term[index],
      color: payload.colors.go,
      count: columns.count[index],
      detail: columns.detail[index],
      pinned: columns.pinned[index] === true,
      search: columns.search[index]
    }));
  }

  function analysisLabel(analysisId) {
    if (analysisId === "rna_mrna") return "RNA";
    const parts = analysisId.split("_");
    const assay = parts.shift().toUpperCase();
    const region = parts.join(" ");
    return `${assay} ${region.charAt(0).toUpperCase()}${region.slice(1)}`;
  }

  function pathwayDirectionLabel(analysisId, direction) {
    if (direction === "ranked") return "Ranked";
    if (analysisId === "rna_mrna") return `RNA ${direction}`;
    const assay = analysisId.startsWith("dte_") ? "DTE" : "RFP";
    return `${assay} ${direction}`;
  }

  function activeAnalysisId() {
    if (state.view === "rna") return "rna_mrna";
    return `${state.view === "dteg" ? "dte" : "rfp"}_${state.region}`;
  }

  function pathwayOptions() {
    const columns = payload.pathways.terms;
    return columns.key.map((value, index) => {
      const members = new Set(columns.member_indices[index]);
      pathwaySets.set(value, members);
      const source = analysisLabel(columns.analysis_id[index]);
      const method = columns.method[index];
      const database = columns.database[index];
      const panel = columns.panel[index];
      const direction = columns.direction[index];
      const score = columns.score[index];
      const metric = method === "gsea"
        ? `NES ${numberValue(score)}` : `Count ${Math.round(score)}`;
      const directionLabel = pathwayDirectionLabel(
        columns.analysis_id[index], direction
      );
      const detail = [
        method.toUpperCase(), database.toUpperCase(),
        panel === "all" ? null : panel, directionLabel,
        `padj ${pValue(columns.padj[index])}`, metric,
        `${columns.member_mapped[index]} contributors`
      ].filter(Boolean).join(" · ");
      return {
        type: "pathway",
        value,
        label: `${source} · ${columns.label[index]}`,
        termLabel: columns.label[index],
        analysisId: columns.analysis_id[index],
        pathwayId: columns.pathway_id[index],
        method,
        database,
        panel,
        direction,
        directionLabel,
        padj: columns.padj[index],
        score,
        memberTotal: columns.member_total[index],
        memberMapped: columns.member_mapped[index],
        color: payload.colors[direction] || payload.colors.go,
        count: columns.member_mapped[index],
        detail,
        search: `${columns.pathway_id[index]} ${columns.label[index]} ${detail}`.toLowerCase()
      };
    });
  }

  function activePathwayOptions() {
    const analysisId = activeAnalysisId();
    return allPathwayOptions.filter((option) => option.analysisId === analysisId);
  }

  function filteredPathwayOptions() {
    return activePathwayOptions().filter((option) =>
      option.method === state.pathwayMethod &&
      (state.pathwayDatabase === "all" || option.database === state.pathwayDatabase) &&
      (state.pathwayDirection === "both" || option.direction === state.pathwayDirection)
    );
  }

  const regulationOptions = columnOptions(payload.options.regulation, "regulation");
  const curatedOptions = columnOptions(payload.options.curated, "curated");
  const allGoOptions = goOptions();
  const allPathwayOptions = pathwayOptions();
  const featureOptions = [...new Set(genes.feature_type)]
    .filter((value) => value && value !== "Host")
    .sort((a, b) => a.localeCompare(b))
    .map((value, index) => ({
      type: "feature",
      value,
      label: value,
      color: payload.colors.highlight[index % payload.colors.highlight.length],
      count: genes.feature_type.filter((candidate) => candidate === value).length,
      detail: `${value} features`
    }));
  const allGeneOptions = genes.tx_id.map((txId, geneIndex) => {
    const symbol = genes.symbol[geneIndex] || txId;
    return {
      type: "gene",
      value: txId,
      label: symbol,
      color: "#785EF0",
      count: 1,
      detail: txId,
      search: [
        symbol, txId, genes.gene_id[geneIndex],
        genes.description[geneIndex], genes.feature_type[geneIndex]
      ].join(" ").toLowerCase()
    };
  });

  function makeSegment(label, values, current, onChange) {
    const field = make("div", "control-field");
    field.append(make("div", "control-label", label));
    const segment = make("div", "segmented-control");
    const buttons = new Map();
    values.forEach((item) => {
      const button = make("button", "segment-button", item.label);
      button.type = "button";
      button.dataset.value = item.value;
      if (item.value === current) button.classList.add("active");
      button.addEventListener("click", () => {
        buttons.forEach((candidate) => candidate.classList.remove("active"));
        button.classList.add("active");
        onChange(item.value);
      });
      buttons.set(item.value, button);
      segment.append(button);
    });
    field.append(segment);
    return { field, buttons };
  }

  const viewControl = makeSegment("View", [
    { value: "dteg", label: "DTEG" },
    { value: "rfp", label: "RFP" },
    { value: "rna", label: "RNA" }
  ], state.view, (value) => {
    state.view = value;
    plotControl.field.hidden = value === "dteg";
    regionLabel.textContent = value === "rna" ? "DTE region" : "Region";
    renderPlot();
  });

  const plotControl = makeSegment("Plot", [
    { value: "volcano", label: "Volcano" },
    { value: "ma", label: "MA" }
  ], state.plot, (value) => {
    state.plot = value;
    renderPlot();
  });
  plotControl.field.hidden = true;

  const regionControl = makeSegment("Region", payload.regions.map((region) => ({
    value: region,
    label: region.charAt(0).toUpperCase() + region.slice(1)
  })), state.region, (value) => {
    state.region = value;
    renderPlot();
  });
  const regionLabel = regionControl.field.querySelector(".control-label");

  const pathwayMethodControl = makeSegment("Method", [
    { value: "gsea", label: "GSEA" },
    { value: "ora", label: "ORA" }
  ], state.pathwayMethod, (value) => {
    state.pathwayMethod = value;
    renderPathwayPanel();
  });
  const pathwayDatabaseControl = makeSegment("Database", [
    { value: "all", label: "All" },
    { value: "go", label: "GO" },
    { value: "kegg", label: "KEGG" },
    { value: "msigdb", label: "MSigDB" }
  ], state.pathwayDatabase, (value) => {
    state.pathwayDatabase = value;
    renderPathwayPanel();
  });
  const pathwayDirectionControl = makeSegment("Direction", [
    { value: "both", label: "Both" },
    { value: "up", label: "Up" },
    { value: "down", label: "Down" }
  ], state.pathwayDirection, (value) => {
    state.pathwayDirection = value;
    renderPathwayPanel();
  });
  pathwayControls.append(
    pathwayMethodControl.field,
    pathwayDatabaseControl.field,
    pathwayDirectionControl.field
  );

  function optionKey(option) {
    return `${option.type}:${option.value}`;
  }

  function makeGroup(name, color, sources = []) {
    groupSequence += 1;
    return {
      id: `color-group-${groupSequence}`,
      name,
      color: color.toUpperCase(),
      sources: sources.map((source) => ({ ...source }))
    };
  }

  function cloneGroups(groups) {
    return groups.map((group) => ({
      ...group,
      sources: group.sources.map((source) => ({ ...source }))
    }));
  }

  state.groups = regulationOptions.map((option) => makeGroup(
    option.label.charAt(0).toUpperCase() + option.label.slice(1),
    option.color,
    [option]
  ));

  function selectedOptions(kind) {
    return kind === "highlight"
      ? state.groups.flatMap((group) => group.sources)
      : state.exclusions;
  }

  function findSelected(kind, option, groups = state.groups) {
    const key = optionKey(option);
    if (kind === "exclude") {
      return state.exclusions.find((candidate) => optionKey(candidate) === key);
    }
    for (const group of groups) {
      const source = group.sources.find((candidate) => optionKey(candidate) === key);
      if (source) return { group, source };
    }
    return null;
  }

  function allocateHighlightColor(groups = state.groups) {
    const used = new Set(groups.map((group) => group.color.toUpperCase()));
    const available = payload.colors.highlight.find((color) => !used.has(color));
    return available || payload.colors.highlight[groups.length %
      payload.colors.highlight.length];
  }

  function makeTermPicker(kind, label, emptyLabel) {
    const field = make("div", `control-field highlight-field term-${kind}`);
    field.append(make("div", "control-label", label));
    const trigger = make("button", "highlight-trigger");
    trigger.type = "button";
    trigger.setAttribute("aria-expanded", "false");
    const triggerText = make("span", "trigger-text", emptyLabel);
    const chevron = make("span", "trigger-chevron", "⌄");
    trigger.append(triggerText, chevron);
    const popover = make("div", "highlight-popover");
    popover.hidden = true;
    const search = make("input", "highlight-search");
    search.type = "search";
    search.placeholder = "Search gene, pathway, group, or GO";
    search.autocomplete = "off";
    const options = make("div", "highlight-options");
    popover.append(search, options);
    field.append(trigger, popover);

    const picker = {
      kind, emptyLabel, field, trigger, triggerText, popover, search,
      options, open: false
    };
    trigger.addEventListener("click", () => togglePicker(picker));
    search.addEventListener("input", () => renderPickerMenu(picker));
    search.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closePicker(picker);
      if (event.key === "Enter") {
        const first = options.querySelector(".highlight-option:not(.reset-option)");
        if (first) first.click();
      }
    });
    return picker;
  }

  function togglePicker(picker) {
    if (openPicker && openPicker !== picker) closePicker(openPicker);
    picker.open = !picker.open;
    picker.popover.hidden = !picker.open;
    picker.trigger.setAttribute("aria-expanded", String(picker.open));
    openPicker = picker.open ? picker : null;
    if (picker.open) {
      picker.search.focus();
      renderPickerMenu(picker);
    }
  }

  function closePicker(picker) {
    if (!picker) return;
    picker.open = false;
    picker.popover.hidden = true;
    picker.trigger.setAttribute("aria-expanded", "false");
    if (openPicker === picker) openPicker = null;
  }

  function currentGeneIndices() {
    return new Set(currentRows.map((row) => row.geneIndex));
  }

  function optionCount(option) {
    const regulationMap = dteRegulationMap();
    let count = 0;
    currentGeneIndices().forEach((geneIndex) => {
      if (optionMembership(option, geneIndex, regulationMap)) count += 1;
    });
    return count;
  }

  function toggleSelection(picker, option) {
    const selected = findSelected(picker.kind, option);
    if (picker.kind === "exclude") {
      if (selected) {
        state.exclusions.splice(state.exclusions.indexOf(selected), 1);
      } else {
        state.exclusions.push({ ...option });
      }
    } else if (selected) {
      const index = selected.group.sources.indexOf(selected.source);
      selected.group.sources.splice(index, 1);
      state.groups = state.groups.filter((group) => group.sources.length);
    } else {
      state.groups.unshift(makeGroup(option.label, allocateHighlightColor(), [option]));
    }
    renderPlot();
  }

  function clearSelections(picker) {
    if (picker.kind === "highlight") state.groups = [];
    else state.exclusions.length = 0;
    renderPlot();
  }

  function renderSelectedTerms(picker) {
    if (picker.kind === "highlight") {
      picker.triggerText.textContent = state.groups.length
        ? `${state.groups.length} color group${state.groups.length === 1 ? "" : "s"}`
        : picker.emptyLabel;
      return;
    }
    picker.triggerText.textContent = state.exclusions.length
      ? `${state.exclusions.length} selection${state.exclusions.length === 1 ? "" : "s"}`
      : picker.emptyLabel;
  }

  function addPickerOption(picker, option, section) {
    const selected = findSelected(picker.kind, option);
    const button = make("button", "highlight-option");
    button.type = "button";
    button.dataset.section = section;
    button.setAttribute("aria-pressed", String(Boolean(selected)));
    if (selected) button.classList.add("selected");
    const swatch = make("span", "option-swatch");
    swatch.style.backgroundColor = picker.kind === "highlight"
      ? (selected ? selected.group.color : allocateHighlightColor()) : "#64748B";
    const copy = make("span", "option-copy");
    copy.append(make("span", "option-label", option.label));
    copy.append(make("span", "option-detail",
      `${selected ? "Selected · " : ""}${option.detail}`));
    const count = make("span", "option-count", String(optionCount(option)));
    button.append(swatch, copy, count);
    button.addEventListener("click", () => toggleSelection(picker, option));
    picker.options.append(button);
  }

  function addPickerSection(picker, label, options) {
    if (!options.length) return;
    picker.options.append(make("div", "option-section", label));
    options.forEach((option) => addPickerOption(picker, option, label));
  }

  function renderPickerMenu(picker) {
    picker.options.replaceChildren();
    const normalized = picker.search.value.trim().toLowerCase();
    const selected = selectedOptions(picker.kind);
    if (!normalized) {
      if (selected.length) {
        const reset = make("button", "highlight-option reset-option");
        reset.type = "button";
        reset.append(make("span", "option-reset-icon", "×"));
        const copy = make("span", "option-copy");
        copy.append(make("span", "option-label",
          picker.kind === "highlight" ? "Clear color groups" : "Clear exclusions"));
        copy.append(make("span", "option-detail", `Remove ${selected.length} selections`));
        reset.append(copy);
        reset.addEventListener("click", () => clearSelections(picker));
        picker.options.append(reset);
      }
      addPickerSection(picker, "Top pathways",
        filteredPathwayOptions().slice(0, 8));
      addPickerSection(picker, "Feature sets", featureOptions);
      addPickerSection(picker, "Translational regulation", regulationOptions);
      addPickerSection(picker, "Curated groups", curatedOptions);
      addPickerSection(picker, "Suggested GO", allGoOptions.filter((option) => option.pinned));
      return;
    }

    const fixed = [...featureOptions, ...regulationOptions, ...curatedOptions].filter((option) =>
      `${option.label} ${option.value} ${option.detail}`.toLowerCase().includes(normalized)
    );
    const go = allGoOptions.filter((option) =>
      `${option.search} ${option.label} ${option.detail}`.includes(normalized)
    );
    const pathways = activePathwayOptions().filter((option) =>
      option.search.includes(normalized)
    );
    const geneMatches = normalized.length >= 3
      ? allGeneOptions.filter((option) => option.search.includes(normalized))
      : [];
    const matches = [...fixed, ...pathways, ...geneMatches, ...go]
      .sort((a, b) => {
        const aPadj = Number.isFinite(a.padj) ? a.padj : Infinity;
        const bPadj = Number.isFinite(b.padj) ? b.padj : Infinity;
        return Number(b.type === "pathway") - Number(a.type === "pathway") ||
          aPadj - bPadj ||
          Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) ||
          (b.count || 0) - (a.count || 0);
      })
      .slice(0, SEARCH_RESULT_LIMIT);
    if (!matches.length) {
      const message = normalized.length < 3
        ? "Type 3 characters to search genes or pathways"
        : "No matching genes, pathways, or groups";
      picker.options.append(make("div", "empty-options", message));
      return;
    }
    addPickerSection(picker, `Matches · ${matches.length}`, matches);
  }

  const highlightPicker = makeTermPicker("highlight", "Color", "No color groups");
  const excludePicker = makeTermPicker("exclude", "Exclude", "No exclusions");
  controls.append(viewControl.field, plotControl.field, regionControl.field,
                  highlightPicker.field, excludePicker.field);

  const managerBackdrop = make("div", "group-manager-backdrop");
  managerBackdrop.hidden = true;
  const groupManager = make("section", "group-manager-dialog");
  groupManager.setAttribute("role", "dialog");
  groupManager.setAttribute("aria-modal", "true");
  groupManager.setAttribute("aria-labelledby", "group-manager-title");
  const managerHeader = make("header", "group-manager-header");
  const managerHeading = make("div", "group-manager-heading");
  const managerEyebrow = make("div", "group-manager-eyebrow", "Plot colors");
  const managerTitle = make("h2", "group-manager-title", "Manage color groups");
  managerTitle.id = "group-manager-title";
  const managerHelp = make(
    "p", "group-manager-help",
    "Groups are evaluated from top to bottom. The first matching group sets the color."
  );
  managerHeading.append(managerEyebrow, managerTitle, managerHelp);
  const managerClose = make("button", "manager-icon-button", "×");
  managerClose.type = "button";
  managerClose.setAttribute("aria-label", "Cancel and close color group manager");
  managerHeader.append(managerHeading, managerClose);
  const managerList = make("div", "group-manager-list");
  const managerFooter = make("footer", "group-manager-footer");
  const addGroupButton = make("button", "manager-button manager-button-secondary", "+ Group");
  addGroupButton.type = "button";
  const managerFooterActions = make("div", "manager-footer-actions");
  const managerCancel = make("button", "manager-button manager-button-secondary", "Cancel");
  managerCancel.type = "button";
  const managerApply = make("button", "manager-button manager-button-primary", "Apply");
  managerApply.type = "button";
  managerFooterActions.append(managerCancel, managerApply);
  managerFooter.append(addGroupButton, managerFooterActions);
  groupManager.append(managerHeader, managerList, managerFooter);
  managerBackdrop.append(groupManager);
  document.body.append(managerBackdrop);

  function validHex(value) {
    return /^#[0-9A-F]{6}$/.test(String(value).toUpperCase());
  }

  function moveGroup(groups, groupId, targetIndex) {
    const index = groups.findIndex((group) => group.id === groupId);
    if (index < 0) return;
    const [group] = groups.splice(index, 1);
    const adjusted = index < targetIndex ? targetIndex - 1 : targetIndex;
    groups.splice(Math.max(0, Math.min(adjusted, groups.length)), 0, group);
  }

  function moveSource(groups, sourceKey, targetGroupId) {
    let source = null;
    groups.forEach((group) => {
      const index = group.sources.findIndex((candidate) =>
        optionKey(candidate) === sourceKey
      );
      if (index >= 0) [source] = group.sources.splice(index, 1);
    });
    const target = groups.find((group) => group.id === targetGroupId);
    if (source && target) target.sources.push(source);
  }

  function sourceTypeLabel(source) {
    if (source.type === "regulation") return "DTEG";
    if (source.type === "pathway") return source.database.toUpperCase();
    if (source.type === "go") return "GO";
    return source.type.charAt(0).toUpperCase() + source.type.slice(1);
  }

  function updateManagerValidity() {
    const active = groupDraft.filter((group) => group.sources.length);
    const valid = active.every((group) =>
      group.name.trim().length > 0 && validHex(group.color)
    );
    managerApply.disabled = !valid;
  }

  function managerButton(label, className, onClick) {
    const button = make("button", `manager-icon-button ${className}`, label);
    button.type = "button";
    button.addEventListener("click", onClick);
    return button;
  }

  function renderColorControl(group) {
    const wrap = make("div", "group-color-wrap");
    const trigger = make("button", "group-color-trigger");
    trigger.type = "button";
    trigger.title = `Change color ${group.color}`;
    trigger.setAttribute("aria-label", `Change color for ${group.name}`);
    const swatch = make("span", "group-color-swatch");
    if (validHex(group.color)) swatch.style.backgroundColor = group.color;
    trigger.append(swatch);
    trigger.addEventListener("click", () => {
      openColorGroupId = openColorGroupId === group.id ? null : group.id;
      renderGroupManager();
    });
    wrap.append(trigger);
    if (openColorGroupId !== group.id) return wrap;

    const popover = make("div", "group-color-popover");
    const palette = make("div", "group-color-palette");
    payload.colors.highlight.forEach((color) => {
      const choice = make("button", "group-color-choice");
      choice.type = "button";
      choice.title = color;
      choice.setAttribute("aria-label", `Use color ${color}`);
      choice.style.backgroundColor = color;
      if (group.color === color) choice.classList.add("active");
      choice.addEventListener("click", () => {
        group.color = color;
        openColorGroupId = null;
        renderGroupManager();
      });
      palette.append(choice);
    });
    const hex = make("input", "group-hex-input");
    hex.type = "text";
    hex.value = group.color;
    hex.maxLength = 7;
    hex.setAttribute("aria-label", `Hex color for ${group.name}`);
    hex.addEventListener("input", () => {
      group.color = hex.value.trim().toUpperCase();
      hex.classList.toggle("invalid", !validHex(group.color));
      if (validHex(group.color)) swatch.style.backgroundColor = group.color;
      updateManagerValidity();
    });
    popover.append(palette, hex);
    wrap.append(popover);
    return wrap;
  }

  function renderSourceRow(group, source) {
    const sourceKey = optionKey(source);
    const row = make("div", "group-source-row");
    row.draggable = true;
    row.addEventListener("dragstart", (event) => {
      dragPayload = { type: "source", sourceKey };
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", sourceKey);
      row.classList.add("dragging");
    });
    row.addEventListener("dragend", () => {
      dragPayload = null;
      row.classList.remove("dragging");
    });
    const handle = make("span", "source-drag-handle", "⋮⋮");
    handle.setAttribute("aria-hidden", "true");
    const badge = make("span", "source-type-badge", sourceTypeLabel(source));
    const copy = make("span", "source-copy");
    copy.append(make("span", "source-label", source.label));
    copy.append(make("span", "source-detail", source.detail || source.value));
    const actions = make("div", "source-actions");
    const moveWrap = make("div", "source-move-wrap");
    const move = managerButton("Move", "source-move-button", () => {
      const menu = moveWrap.querySelector(".source-move-menu");
      menu.hidden = !menu.hidden;
    });
    move.setAttribute("aria-label", `Move ${source.label} to another group`);
    const moveMenu = make("div", "source-move-menu");
    moveMenu.hidden = true;
    groupDraft.filter((candidate) => candidate.id !== group.id).forEach((candidate) => {
      const destination = make("button", "source-move-option", candidate.name || "Unnamed");
      destination.type = "button";
      destination.addEventListener("click", () => {
        moveSource(groupDraft, sourceKey, candidate.id);
        renderGroupManager();
      });
      moveMenu.append(destination);
    });
    if (!moveMenu.children.length) {
      moveMenu.append(make("div", "source-move-empty", "Create another group first"));
    }
    moveWrap.append(move, moveMenu);
    const remove = managerButton("×", "source-remove-button", () => {
      group.sources = group.sources.filter((candidate) =>
        optionKey(candidate) !== sourceKey
      );
      renderGroupManager();
    });
    remove.setAttribute("aria-label", `Remove ${source.label}`);
    actions.append(moveWrap, remove);
    row.append(handle, badge, copy, actions);
    return row;
  }

  function renderGroupManager() {
    managerList.replaceChildren();
    const regulationMap = dteRegulationMap();
    const assigned = assignRows(groupDraft, visibleRows, regulationMap).assignments;
    if (!groupDraft.length) {
      managerList.append(make(
        "div", "group-manager-empty",
        "No groups. Add one here or select a gene, pathway, group, or GO term."
      ));
    }
    groupDraft.forEach((group, groupIndex) => {
      const card = make("article", "color-group-card");
      card.dataset.groupId = group.id;
      card.addEventListener("dragover", (event) => {
        if (!dragPayload) return;
        event.preventDefault();
        card.classList.add("drop-target");
      });
      card.addEventListener("dragleave", () => card.classList.remove("drop-target"));
      card.addEventListener("drop", (event) => {
        event.preventDefault();
        if (!dragPayload) return;
        if (dragPayload.type === "source") {
          moveSource(groupDraft, dragPayload.sourceKey, group.id);
        } else if (dragPayload.groupId !== group.id) {
          const rect = card.getBoundingClientRect();
          const after = event.clientY > rect.top + rect.height / 2;
          moveGroup(groupDraft, dragPayload.groupId, groupIndex + Number(after));
        }
        dragPayload = null;
        renderGroupManager();
      });

      const header = make("div", "color-group-header");
      const drag = make("button", "group-drag-handle", "⋮⋮");
      drag.type = "button";
      drag.draggable = true;
      drag.setAttribute("aria-label", `Drag ${group.name} to reorder`);
      drag.addEventListener("dragstart", (event) => {
        dragPayload = { type: "group", groupId: group.id };
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", group.id);
        card.classList.add("dragging");
      });
      drag.addEventListener("dragend", () => {
        dragPayload = null;
        card.classList.remove("dragging");
      });
      const name = make("input", "group-name-input");
      name.type = "text";
      name.value = group.name;
      name.setAttribute("aria-label", "Group name");
      name.addEventListener("input", () => {
        group.name = name.value;
        name.classList.toggle("invalid", !group.name.trim());
        updateManagerValidity();
      });
      const count = make(
        "span", "group-gene-count", `${(assigned.get(group.id) || []).length} plotted`
      );
      const order = make("div", "group-order-actions");
      const up = managerButton("↑", "group-order-button", () => {
        moveGroup(groupDraft, group.id, groupIndex - 1);
        renderGroupManager();
      });
      up.disabled = groupIndex === 0;
      up.setAttribute("aria-label", `Move ${group.name} up`);
      const down = managerButton("↓", "group-order-button", () => {
        moveGroup(groupDraft, group.id, groupIndex + 2);
        renderGroupManager();
      });
      down.disabled = groupIndex === groupDraft.length - 1;
      down.setAttribute("aria-label", `Move ${group.name} down`);
      order.append(up, down);
      const remove = managerButton("×", "group-remove-button", () => {
        groupDraft.splice(groupIndex, 1);
        renderGroupManager();
      });
      remove.setAttribute("aria-label", `Delete ${group.name}`);
      header.append(drag, name, renderColorControl(group), count, order, remove);

      const sources = make("div", "group-source-list");
      group.sources.forEach((source) => sources.append(renderSourceRow(group, source)));
      if (!group.sources.length) {
        sources.append(make("div", "group-drop-empty", "Drop selections here"));
      }
      card.append(header, sources);
      managerList.append(card);
    });
    updateManagerValidity();
  }

  function closeGroupManager() {
    managerBackdrop.hidden = true;
    selectionStatus.setAttribute("aria-expanded", "false");
    document.body.classList.remove("group-manager-open");
    groupDraft = null;
    openColorGroupId = null;
    selectionStatus.focus();
  }

  function openGroupManager() {
    closePicker(openPicker);
    groupDraft = cloneGroups(state.groups);
    managerBackdrop.hidden = false;
    selectionStatus.setAttribute("aria-expanded", "true");
    document.body.classList.add("group-manager-open");
    renderGroupManager();
    const first = groupManager.querySelector(".group-name-input, button");
    if (first) first.focus();
  }

  selectionStatus.addEventListener("click", openGroupManager);
  managerClose.addEventListener("click", closeGroupManager);
  managerCancel.addEventListener("click", closeGroupManager);
  managerBackdrop.addEventListener("click", (event) => {
    if (event.target === managerBackdrop) closeGroupManager();
  });
  addGroupButton.addEventListener("click", () => {
    groupDraft.push(makeGroup("New group", allocateHighlightColor(groupDraft)));
    renderGroupManager();
    const names = managerList.querySelectorAll(".group-name-input");
    if (names.length) names[names.length - 1].focus();
  });
  managerApply.addEventListener("click", () => {
    if (managerApply.disabled) return;
    state.groups = cloneGroups(groupDraft.filter((group) => group.sources.length).map(
      (group) => ({ ...group, name: group.name.trim(), color: group.color.toUpperCase() })
    ));
    closeGroupManager();
    renderPlot();
  });

  groupManager.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      closeGroupManager();
      return;
    }
    if (event.key !== "Tab") return;
    const focusable = [...groupManager.querySelectorAll(
      "button:not([disabled]), input:not([disabled])"
    )].filter((node) => !node.closest("[hidden]"));
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  document.addEventListener("click", (event) => {
    if (openPicker && !openPicker.field.contains(event.target)) closePicker(openPicker);
  });

  function refreshPickerMenus() {
    [highlightPicker, excludePicker].forEach((picker) => {
      renderSelectedTerms(picker);
      if (picker.open) renderPickerMenu(picker);
    });
  }

  function pathwayAction(kind, option) {
    const picker = kind === "highlight" ? highlightPicker : excludePicker;
    const selected = Boolean(findSelected(kind, option));
    const label = kind === "highlight"
      ? (selected ? "Highlighted" : "Highlight")
      : (selected ? "Excluded" : "Exclude");
    const button = make("button", `pathway-action pathway-action-${kind}`, label);
    button.type = "button";
    button.setAttribute("aria-pressed", String(selected));
    if (selected) button.classList.add("active");
    button.addEventListener("click", () => toggleSelection(picker, option));
    return button;
  }

  function renderPathwayPanel() {
    const active = activePathwayOptions();
    const options = filteredPathwayOptions().slice().sort((a, b) =>
      a.padj - b.padj || Math.abs(b.score) - Math.abs(a.score) ||
      a.termLabel.localeCompare(b.termLabel)
    );
    pathwayContext.textContent =
      `${analysisLabel(activeAnalysisId())} · ${options.length} shown of ${active.length}`;
    pathwayList.replaceChildren();
    if (!options.length) {
      const message = active.length
        ? "No pathways match these filters"
        : "No significant pathway terms are available for this analysis";
      pathwayList.append(make("div", "pathway-empty", message));
      return;
    }

    options.forEach((option) => {
      const row = make("article", "pathway-row");
      const copy = make("div", "pathway-row-copy");
      const name = make("h3", "pathway-row-title", option.termLabel);
      const identity = make("div", "pathway-row-identity");
      identity.append(
        make("code", "pathway-id", option.pathwayId),
        make(
          "span",
          `pathway-direction direction-${option.direction}`,
          option.directionLabel
        )
      );
      const metadata = make("div", "pathway-row-metadata");
      const scope = [
        option.database.toUpperCase(),
        option.panel === "all" ? null : option.panel,
        `padj ${pValue(option.padj)}`,
        option.method === "gsea"
          ? `NES ${numberValue(option.score)}`
          : `Count ${Math.round(option.score)}`
      ].filter(Boolean);
      scope.forEach((value) => metadata.append(make("span", "pathway-metric", value)));
      const mapped = option.memberMapped === option.memberTotal
        ? `${option.memberMapped} contributors`
        : `${option.memberMapped}/${option.memberTotal} contributors mapped`;
      metadata.append(make("span", "pathway-metric", mapped));
      copy.append(identity, name, metadata);

      const actions = make("div", "pathway-actions");
      actions.append(
        pathwayAction("highlight", option),
        pathwayAction("exclude", option)
      );
      row.append(copy, actions);
      pathwayList.append(row);
    });
  }

  function independentRows(stats, plotType) {
    const rows = [];
    stats.i.forEach((geneIndex, row) => {
      const lfc = statAt(stats, "shrunk_lfc", row);
      const padj = statAt(stats, "padj", row);
      const baseMean = statAt(stats, "base_mean", row);
      let xValue;
      let yValue;
      if (plotType === "volcano") {
        if (!finite(lfc) || !finite(padj) || padj < 0) return;
        xValue = lfc;
        yValue = -Math.log10(Math.max(padj, 1e-300));
      } else {
        if (!finite(lfc) || !finite(baseMean) || baseMean <= 0) return;
        xValue = baseMean;
        yValue = lfc;
      }
      rows.push({
        geneIndex,
        row,
        x: xValue,
        y: yValue,
        hit: statAt(stats, "hit", row) === true,
        direction: lfc >= 0 ? "up" : "down",
        stats
      });
    });
    return rows;
  }

  function dtegRows(dte) {
    const rows = [];
    dte.i.forEach((geneIndex, row) => {
      const rna = statAt(dte.rna, "shrunk_lfc", row);
      const rfp = statAt(dte.rfp, "shrunk_lfc", row);
      const dteLfc = statAt(dte.dte, "lfc", row);
      if (!finite(rna) || !finite(rfp)) return;
      rows.push({
        geneIndex,
        row,
        x: rna,
        y: rfp,
        hit: statAt(dte.dte, "hit", row) === true,
        direction: finite(dteLfc) && dteLfc < 0 ? "down" : "up",
        regulation: dte.regulation[row],
        dte
      });
    });
    return rows;
  }

  function rowHover(item) {
    const lines = annotationHover(item.geneIndex);
    lines.push("");
    if (state.view === "dteg") {
      lines.push(...statHover("RNA", item.dte.rna, item.row));
      lines.push("");
      lines.push(...statHover(`RFP ${state.region}`, item.dte.rfp, item.row));
      lines.push("");
      lines.push(...statHover(`DTE ${state.region}`, item.dte.dte, item.row));
      lines.push(`<b>Regulation:</b> ${escapeHtml(item.dte.regulation[item.row])}`);
    } else {
      const label = state.view === "rna" ? "RNA mRNA" : `RFP ${state.region}`;
      lines.push(...statHover(label, item.stats, item.row));
    }
    return lines.join("<br>");
  }

  function traceFor(rows, name, color, opacity, size, outline, showLegend = true) {
    const empty = !rows.length;
    return {
      type: "scattergl",
      mode: "markers",
      name,
      showlegend: showLegend,
      x: empty ? [null] : rows.map((row) => row.x),
      y: empty ? [null] : rows.map((row) => row.y),
      text: empty ? ["No visible genes"] : rows.map(rowHover),
      hoverinfo: empty ? "skip" : "text",
      // Carries the gene index through plotly so a click event can resolve which
      // gene was hit.
      customdata: empty ? [null] : rows.map((row) => row.geneIndex),
      marker: {
        color,
        opacity,
        size,
        line: { color: outline || "rgba(15,23,42,0)", width: outline ? 1 : 0 }
      }
    };
  }

  function matchesAny(options, geneIndex, regulationMap) {
    return options.some((option) => optionMembership(option, geneIndex, regulationMap));
  }

  function assignRows(groups, rows, regulationMap) {
    const assigned = new Set();
    const assignments = new Map();
    groups.forEach((group) => {
      const selected = rows.filter((row) => {
        if (assigned.has(row.geneIndex) ||
            !matchesAny(group.sources, row.geneIndex, regulationMap)) return false;
        assigned.add(row.geneIndex);
        return true;
      });
      assignments.set(group.id, selected);
    });
    return {
      assignments,
      ungrouped: rows.filter((row) => !assigned.has(row.geneIndex))
    };
  }

  function highlightedGeneCount(rows, regulationMap) {
    const custom = state.groups.flatMap((group) =>
      group.sources.filter((source) => source.type !== "regulation")
    );
    return rows.filter((row) => matchesAny(custom, row.geneIndex, regulationMap)).length;
  }

  function groupedTraces(rows, regulationMap) {
    const grouped = assignRows(state.groups, rows, regulationMap);
    const traces = [];
    if (grouped.ungrouped.length) {
      traces.push(traceFor(
        grouped.ungrouped,
        "Background",
        payload.colors.nonsignificant,
        0.48,
        5
      ));
    }
    traces.push(...state.groups.map((group) => {
      const selected = grouped.assignments.get(group.id) || [];
      const custom = group.sources.some((source) => source.type !== "regulation");
      const onlyNoChange = group.sources.length === 1 &&
        group.sources[0].type === "regulation" &&
        group.sources[0].value === "no clear change";
      return traceFor(
        selected,
        group.name,
        group.color,
        custom ? 0.94 : (onlyNoChange ? 0.42 : 0.82),
        custom ? 8 : (onlyNoChange ? 5 : 7),
        custom ? "#0F172A" : null
      );
    }));
    selectionStatusText.textContent =
      `Selections · ${highlightedGeneCount(rows, regulationMap)} highlighted genes`;
    return traces;
  }

  function dtegShapes(rows) {
    let lower = 0;
    let upper = 0;
    rows.forEach((row) => {
      lower = Math.min(lower, row.x, row.y);
      upper = Math.max(upper, row.x, row.y);
    });
    const padding = Math.max((upper - lower) * 0.04, 0.25);
    lower -= padding;
    upper += padding;
    return [
      { type: "line", x0: lower, x1: upper, y0: lower, y1: upper,
        line: { color: "#94A3B8", width: 1, dash: "dot" } },
      { type: "line", x0: 0, x1: 1, xref: "paper", y0: 0, y1: 0,
        line: { color: "#CBD5E1", width: 1 } },
      { type: "line", x0: 0, x1: 0, y0: 0, y1: 1, yref: "paper",
        line: { color: "#CBD5E1", width: 1 } }
    ];
  }

  function plotDefinition() {
    if (state.view === "dteg") {
      const rows = dtegRows(payload.dte[state.region]);
      return {
        rows,
        title: "Differential translational efficiency",
        detail: `${state.region} RFP occupancy relative to mRNA · colors show regulation`,
        xTitle: "RNA shrunken log2 fold change",
        yTitle: "RFP shrunken log2 fold change",
        xType: "linear",
        shapes: dtegShapes(rows)
      };
    }
    const stats = state.view === "rna" ? payload.rna : payload.rfp[state.region];
    const assay = state.view === "rna" ? "RNA mRNA" : `RFP ${state.region}`;
    if (state.plot === "volcano") {
      return {
        rows: independentRows(stats, "volcano"),
        title: `${assay} differential expression`,
        detail: `Volcano · colors show ${state.region} DTEG regulation`,
        xTitle: "Shrunken log2 fold change",
        yTitle: "−log10 adjusted p-value",
        xType: "linear",
        shapes: [
          { type: "line", x0: -payload.meta.lfc_threshold,
            x1: -payload.meta.lfc_threshold, y0: 0, y1: 1, yref: "paper",
            line: { color: "#94A3B8", width: 1, dash: "dot" } },
          { type: "line", x0: payload.meta.lfc_threshold,
            x1: payload.meta.lfc_threshold, y0: 0, y1: 1, yref: "paper",
            line: { color: "#94A3B8", width: 1, dash: "dot" } },
          { type: "line", x0: 0, x1: 1, xref: "paper",
            y0: -Math.log10(payload.meta.padj_threshold),
            y1: -Math.log10(payload.meta.padj_threshold),
            line: { color: "#94A3B8", width: 1, dash: "dot" } }
        ]
      };
    }
    return {
      rows: independentRows(stats, "ma"),
      title: `${assay} differential expression`,
      detail: `MA · colors show ${state.region} DTEG regulation`,
      xTitle: "Mean normalized count",
      yTitle: "Shrunken log2 fold change",
      xType: "log",
      shapes: [
        { type: "line", x0: 0, x1: 1, xref: "paper", y0: 0, y1: 0,
          line: { color: "#94A3B8", width: 1 } },
        { type: "line", x0: 0, x1: 1, xref: "paper",
          y0: -payload.meta.lfc_threshold, y1: -payload.meta.lfc_threshold,
          line: { color: "#94A3B8", width: 1, dash: "dot" } },
        { type: "line", x0: 0, x1: 1, xref: "paper",
          y0: payload.meta.lfc_threshold, y1: payload.meta.lfc_threshold,
          line: { color: "#94A3B8", width: 1, dash: "dot" } }
      ]
    };
  }

  // ------------------------------------------------------------ gene labels

  const LABEL_FONT_SIZE = 11;
  // plotly draws annotations before we can measure them, so box sizes are
  // estimated. 0.62em per character is the usual ratio for the Inter/system
  // stack at this size and only needs to be close: the repel pass leaves a gap
  // either way, and over-estimating just spaces labels slightly further apart.
  const LABEL_CHAR_WIDTH = LABEL_FONT_SIZE * 0.62;
  const LABEL_BOX_PAD_X = 10;
  const LABEL_BOX_HEIGHT = LABEL_FONT_SIZE + 8;
  const LABEL_GAP = 3;
  const LABEL_REST_OFFSET = 15;
  const labelOffsets = new Map();
  let labelRevision = 0;

  function resetLabelOffsets() {
    labelOffsets.clear();
    labelRevision += 1;
  }

  function labelEditRevision() {
    return [state.view, state.plot, state.region,
      state.labels.size, labelRevision].join("|");
  }

  // Plotly annotations use axis coordinates. On a log axis that is log10(data),
  // while the marker rows retain the original data value.
  function annotationCoordinate(value, axis) {
    return axis.type === "log" ? Math.log(value) / Math.LN10 : value;
  }

  function geneLabelText(geneIndex) {
    // payload genes.symbol already falls back to the transcript id when the
    // annotation has no gene symbol, so this is never blank.
    return genes.symbol[geneIndex] || genes.gene_id[geneIndex] ||
      genes.tx_id[geneIndex];
  }

  function labelBoxWidth(text) {
    return text.length * LABEL_CHAR_WIDTH + LABEL_BOX_PAD_X * 2;
  }

  function clampToBounds(item, bounds) {
    item.lx = Math.min(Math.max(item.lx, bounds.left + item.w / 2),
      bounds.right - item.w / 2);
    item.ly = Math.min(Math.max(item.ly, bounds.top + item.h / 2),
      bounds.bottom - item.h / 2);
  }

  // ggrepel's job, as a constraint solver rather than a force simulation. Each
  // sweep seats every label a little closer to its marker, then separates any
  // two boxes that overlap along whichever axis they overlap least, then pushes
  // boxes off any labelled marker they cover. Corrections are applied in place
  // (Gauss-Seidel) instead of summed and applied at the end: a label in a dense
  // cluster is pushed by every neighbour at once, and summing those makes it
  // overshoot and oscillate, which is what a naive force loop does here.
  //
  // Unlike ggrepel this repels only from the *labelled* markers, not from all
  // 10k points -- that would be O(labels x 10k) per sweep, and the win that
  // matters visually is keeping a label off the dots it is naming.
  function repelLabels(items, bounds) {
    // Cost is sweeps x labels^2 and this reruns on every zoom, so trade polish
    // for responsiveness once the plot is crowded enough that a pixel or two of
    // overlap will not be noticed anyway.
    const sweeps = items.length > 80 ? 80 : 200;
    items.forEach((item) => {
      item.lx = item.px;
      item.ly = item.py - LABEL_REST_OFFSET;
    });
    for (let sweep = 0; sweep < sweeps; sweep++) {
      // Resolve each overlap in full. Half-corrections look safer but leave
      // boxes wedged: a label pinned between two neighbours never clears either
      // of them, and 30 labels on one cluster stay a pile.
      const relax = 1;
      // Pull back toward a seat just above the marker, fading out over the
      // sweeps. It only has to keep labels from drifting off across the panel;
      // held at full strength to the end it would just undo the separation.
      const spring = 0.006 * (1 - sweep / sweeps);
      items.forEach((a) => {
        a.lx += (a.px - a.lx) * spring;
        a.ly += (a.py - LABEL_REST_OFFSET - a.ly) * spring;
      });
      // Marker avoidance before box separation, so that box separation is the
      // constraint left satisfied when the sweep ends. The other order lets the
      // markers shove boxes back into each other on the final sweep.
      items.forEach((a) => {
        items.forEach((b) => {
          const gapX = a.w / 2 + LABEL_GAP + 4 - Math.abs(b.px - a.lx);
          const gapY = a.h / 2 + LABEL_GAP + 4 - Math.abs(b.py - a.ly);
          if (gapX <= 0 || gapY <= 0) return;
          // Nudged rather than resolved outright: this pass runs against every
          // labelled marker at once, and clearing each one fully would fling a
          // label out of a dense cluster in a single sweep.
          if (gapX < gapY) a.lx += (b.px < a.lx ? 1 : -1) * gapX * 0.3;
          else a.ly += (b.py < a.ly ? 1 : -1) * gapY * 0.3;
        });
        clampToBounds(a, bounds);
      });
      for (let i = 0; i < items.length; i++) {
        const a = items[i];
        for (let j = i + 1; j < items.length; j++) {
          const b = items[j];
          const gapX = (a.w + b.w) / 2 + LABEL_GAP - Math.abs(b.lx - a.lx);
          const gapY = (a.h + b.h) / 2 + LABEL_GAP - Math.abs(b.ly - a.ly);
          if (gapX <= 0 || gapY <= 0) continue;
          if (gapX < gapY) {
            const push = (b.lx < a.lx ? -1 : 1) * gapX * 0.5 * relax;
            a.lx -= push; b.lx += push;
          } else {
            const push = (b.ly < a.ly ? -1 : 1) * gapY * 0.5 * relax;
            a.ly -= push; b.ly += push;
          }
          clampToBounds(a, bounds);
          clampToBounds(b, bounds);
        }
      }
    }
  }

  function labelAnnotations() {
    labelledGenes = [];
    if (!state.labels.size || !el._fullLayout) return [];
    const full = el._fullLayout;
    const xa = full.xaxis;
    const ya = full.yaxis;
    if (!xa || !ya || !full._size) return [];
    const size = full._size;
    const width = full.width - size.l - size.r;
    const height = full.height - size.t - size.b;
    const items = [];
    visibleRows.forEach((row) => {
      if (!state.labels.has(row.geneIndex)) return;
      const x = annotationCoordinate(row.x, xa);
      const y = annotationCoordinate(row.y, ya);
      const px = xa.d2p(x);
      const py = ya.d2p(y);
      // d2p returns null outside the axis range for log axes, and points panned
      // out of view should not drag a label in from the edge.
      if (!finite(px) || !finite(py)) return;
      if (px < 0 || px > width || py < 0 || py > height) return;
      const text = geneLabelText(row.geneIndex);
      items.push({ px, py, text, w: labelBoxWidth(text), h: LABEL_BOX_HEIGHT,
        row, x, y });
    });
    if (!items.length) return [];
    repelLabels(items, { left: 0, top: 0, right: width, bottom: height });
    items.forEach((item) => {
      const offset = labelOffsets.get(item.row.geneIndex);
      if (!offset) return;
      item.lx = item.px + offset.ax;
      item.ly = item.py + offset.ay;
    });
    labelledGenes = items.map((item) => item.row.geneIndex);
    return items.map((item) => ({
      x: item.x,
      y: item.y,
      xref: "x",
      yref: "y",
      text: escapeHtml(item.text),
      ax: item.lx - item.px,
      ay: item.ly - item.py,
      axref: "pixel",
      ayref: "pixel",
      showarrow: true,
      arrowhead: 0,
      arrowsize: 1,
      arrowwidth: 1,
      arrowcolor: "rgba(15,23,42,0.45)",
      standoff: 5,
      align: "center",
      bgcolor: "rgba(248,250,252,0.9)",
      bordercolor: "rgba(15,23,42,0.35)",
      borderwidth: 1,
      borderpad: 3,
      captureevents: true,
      font: { size: LABEL_FONT_SIZE, color: "#0F172A",
        family: "Inter, ui-sans-serif, system-ui, sans-serif" }
    }));
  }

  // plotly_clickannotation reports the annotation's array index and nothing
  // else, so the gene behind each label has to be remembered alongside it.
  let labelledGenes = [];

  // Relayouts are asynchronous. Keep one final pass queued so a zoom or a
  // completed Plotly.react cannot lose its redraw behind an earlier pass.
  let labelRelayoutInFlight = false;
  let labelRelayoutQueued = false;

  function renderLabels() {
    labelRelayoutQueued = true;
    if (labelRelayoutInFlight) return;
    labelRelayoutQueued = false;
    labelRelayoutInFlight = true;
    Promise.resolve(Plotly.relayout(el, {
      annotations: labelAnnotations(),
      editrevision: labelEditRevision()
    }))
      .catch((error) => console.error("Label layout failed", error))
      .finally(() => {
        labelRelayoutInFlight = false;
        if (labelRelayoutQueued) renderLabels();
      });
  }

  function renderLabelStatus() {
    const count = state.labels.size;
    labelStatusText.textContent = count
      ? `${count} gene label${count === 1 ? "" : "s"}`
      : "Click a gene to label it";
    labelStatus.classList.toggle("empty", count === 0);
    labelClear.hidden = count === 0;
  }

  function toggleLabel(geneIndex) {
    if (geneIndex === null || geneIndex === undefined) return;
    if (state.labels.has(geneIndex)) {
      state.labels.delete(geneIndex);
      labelOffsets.delete(geneIndex);
      labelRevision += 1;
    }
    else if (state.labels.size >= LABEL_LIMIT) {
      chartDetail.textContent =
        `Label limit reached · ${LABEL_LIMIT} genes. Clear some to add more.`;
      return;
    } else {
      state.labels.add(geneIndex);
      labelRevision += 1;
    }
    renderLabels();
    renderLabelStatus();
  }

  // Keep rows that clear the padj threshold, order by padj then descending
  // effect size, and take the top N within each direction. The DTEG scatter
  // ranks on the raw interaction LFC over tested rows only.
  function topHitRows() {
    const dteg = state.view === "dteg";
    const ranked = [];
    visibleRows.forEach((row) => {
      const stats = dteg ? row.dte.dte : row.stats;
      if (dteg && statAt(stats, "tested", row.row) !== true) return;
      const padj = statAt(stats, "padj", row.row);
      const lfc = statAt(stats, dteg ? "lfc" : "shrunk_lfc", row.row);
      if (!finite(padj) || !finite(lfc)) return;
      if (padj >= payload.meta.padj_threshold) return;
      ranked.push({ row, padj, effect: Math.abs(lfc) });
    });
    ranked.sort((a, b) => a.padj - b.padj || b.effect - a.effect);
    const taken = new Map();
    const selected = [];
    ranked.forEach((item) => {
      const direction = item.row.direction;
      const count = taken.get(direction) || 0;
      if (count >= LABEL_TOP_N) return;
      taken.set(direction, count + 1);
      selected.push(item.row.geneIndex);
    });
    return selected;
  }

  function labelTopHits() {
    const selected = topHitRows();
    if (!selected.length) {
      chartDetail.textContent =
        `No gene clears padj < ${payload.meta.padj_threshold} in this view.`;
      return;
    }
    let added = 0;
    selected.forEach((geneIndex) => {
      if (state.labels.has(geneIndex)) return;
      if (state.labels.size >= LABEL_LIMIT) return;
      state.labels.add(geneIndex);
      added += 1;
    });
    if (added) labelRevision += 1;
    renderLabels();
    renderLabelStatus();
  }

  // -------------------------------------------------------------- export

  // plotly appends the extension itself, so this is the stem only.
  function exportFilename() {
    const slug = (value) => String(value)
      .replace(/[^A-Za-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "");
    const axes = state.view === "dteg"
      ? `dteg_${slug(state.region)}_scatter`
      : `${slug(state.view)}_${slug(state.region)}_${slug(state.plot)}`;
    return `${slug(payload.meta.contrast_id)}_${axes}`;
  }

  // The on-screen traces are scattergl: WebGL keeps 10k markers interactive, but
  // plotly can only snapshot that layer as a bitmap, so an SVG export of it would
  // be a raster image in an SVG wrapper and a scaled-up PNG would be blurry.
  // Re-rendering the same figure through the SVG "scatter" renderer costs a few
  // seconds and gives real vector markers for both formats.
  function exportTraces() {
    return lastFigure.traces.map((trace) => Object.assign({}, trace, {
      type: "scatter",
      marker: Object.assign({}, trace.marker),
      hoverinfo: "skip"
    }));
  }

  // Zoom and pan are written back into el.layout by plotly, so the export has to
  // read the axis ranges from there rather than from the layout we last sent.
  function exportLayout(width, height) {
    // Gene labels live on el.layout rather than on the layout we last sent, for
    // the same reason: renderLabels writes them straight onto the graph div.
    const annotations = (el.layout && el.layout.annotations) || [];
    const layout = Object.assign({}, lastFigure.layout, {
      autosize: false, width, height, annotations
    });
    ["xaxis", "yaxis"].forEach((axis) => {
      const current = el.layout && el.layout[axis];
      layout[axis] = Object.assign({}, layout[axis]);
      if (current && Array.isArray(current.range) && !current.autorange) {
        layout[axis].range = current.range.slice();
      }
    });
    return layout;
  }

  function exportFigure(format) {
    if (!lastFigure) return;
    const button = exportButtons.get(format);
    if (button.disabled) return;
    exportButtons.forEach((candidate) => { candidate.disabled = true; });
    button.classList.add("busy");
    const width = Math.max(el.clientWidth || 0, 640);
    const height = Math.max(el.clientHeight || 0, 480);
    const figure = { data: exportTraces(), layout: exportLayout(width, height) };
    // Give the browser a frame to paint the busy state before the SVG renderer
    // blocks the main thread.
    requestAnimationFrame(() => {
      Plotly.downloadImage(figure, {
        format,
        width,
        height,
        scale: format === "png" ? 3 : 1,
        filename: exportFilename()
      }).catch((error) => {
        console.error("Figure export failed", error);
        chartDetail.textContent = `Export failed · ${error && error.message
          ? error.message : "see the browser console"}`;
      }).finally(() => {
        button.classList.remove("busy");
        exportButtons.forEach((candidate) => { candidate.disabled = false; });
      });
    });
  }

  function renderPlot() {
    resetLabelOffsets();
    const definition = plotDefinition();
    currentRows = definition.rows;
    const regulationMap = dteRegulationMap();
    visibleRows = currentRows.filter((row) =>
      !matchesAny(state.exclusions, row.geneIndex, regulationMap)
    );
    const excludedCount = currentRows.length - visibleRows.length;
    chartTitle.textContent = definition.title;
    chartDetail.textContent =
      `${definition.detail} · ${visibleRows.length} shown of ${currentRows.length} tested genes` +
      ` · ${excludedCount} excluded`;
    const traces = groupedTraces(visibleRows, regulationMap);
    const shapes = state.view === "dteg"
      ? dtegShapes(visibleRows) : definition.shapes;
    const exclusionRevision = state.exclusions.map(optionKey).join("|");
    const narrow = el.clientWidth < 720;
    const legend = narrow
      ? {
          orientation: "h",
          x: 0, y: 1.04, xanchor: "left", yanchor: "bottom",
          font: { size: 11 }
        }
      : {
          orientation: "v",
          x: 1.02, y: 1, xanchor: "left", yanchor: "top",
          bgcolor: "rgba(248,250,252,0.92)",
          bordercolor: "rgba(15,23,42,0.12)", borderwidth: 1,
          font: { size: 11 }
        };
    const layout = {
      autosize: true,
      margin: { l: 72, r: narrow ? 24 : 216, t: narrow ? 88 : 20, b: 64 },
      paper_bgcolor: "#F8FAFC",
      plot_bgcolor: "#F8FAFC",
      font: { family: "Inter, ui-sans-serif, system-ui, sans-serif", color: "#334155" },
      hoverlabel: { align: "left", bgcolor: "#0F172A", bordercolor: "#0F172A",
        font: { color: "#F8FAFC", family: "ui-monospace, SFMono-Regular, monospace",
          size: 12 } },
      legend,
      xaxis: { title: definition.xTitle, type: definition.xType, zeroline: false,
        gridcolor: "#E2E8F0", linecolor: "#CBD5E1", tickfont: { size: 12 } },
      yaxis: { title: definition.yTitle, zeroline: false, gridcolor: "#E2E8F0",
        linecolor: "#CBD5E1", tickfont: { size: 12 } },
      shapes,
      uirevision: `${state.view}-${state.plot}-${state.region}-${exclusionRevision}`,
      editrevision: labelEditRevision()
    };
    const config = {
      responsive: true,
      displaylogo: false,
      scrollZoom: true,
      edits: { annotationTail: true, annotationPosition: false,
        annotationText: false },
      // toImage would snapshot the WebGL layer as a bitmap; the SVG/PNG buttons
      // in the chart header re-render through the SVG backend instead.
      modeBarButtonsToRemove: ["lasso2d", "select2d", "toImage"]
    };
    lastFigure = { traces, layout };
    // Plotly.react rebuilds layout from this object, which carries no
    // annotations, so the labels have to be reapplied after every render --
    // their pixel offsets are stale anyway once the axes change.
    plotRenderInFlight = true;
    const renderRevision = ++plotRenderRevision;
    Promise.resolve(Plotly.react(el, traces, layout, config)).then(() => {
      if (renderRevision !== plotRenderRevision) return;
      plotRenderInFlight = false;
      bindPlotEvents();
      renderLabels();
    });
    renderLabelStatus();
    refreshPickerMenus();
    renderPathwayPanel();
  }

  let plotEventsBound = false;
  let plotRenderInFlight = false;
  let plotRenderRevision = 0;

  function bindPlotEvents() {
    if (plotEventsBound || typeof el.on !== "function") return;
    plotEventsBound = true;
    el.on("plotly_click", (event) => {
      const point = event && event.points && event.points[0];
      if (!point) return;
      let geneIndex = point.customdata;
      if (geneIndex === null || geneIndex === undefined) {
        // Fallback for the case where plotly does not echo customdata back on a
        // scattergl point: the trace still knows its own row order.
        const trace = lastFigure && lastFigure.traces[point.curveNumber];
        geneIndex = trace && trace.customdata
          ? trace.customdata[point.pointNumber] : undefined;
      }
      toggleLabel(geneIndex);
    });
    // Clicking the label itself is the natural way to take it off again.
    el.on("plotly_clickannotation", (event) => {
      if (!event || typeof event.index !== "number") return;
      const geneIndex = labelledGenes[event.index];
      if (geneIndex !== undefined) toggleLabel(geneIndex);
      if (event.event) event.event.stopPropagation();
    });
    el.on("plotly_relayout", (event) => {
      if (!event || labelRelayoutInFlight || plotRenderInFlight) return;
      const keys = Object.keys(event);
      const axisChanged = keys.some((key) =>
        /^[xy]axis\d*\.(range(\[\d\])?|autorange)$/.test(key) ||
        key === "autosize" || key === "width" || key === "height"
      );
      // Zoom, pan, autoscale and resize get fresh automatic placement. The
      // selected genes remain labelled; only manual offsets are ephemeral.
      if (axisChanged) {
        resetLabelOffsets();
        renderLabels();
        return;
      }

      let touched = false;
      keys.forEach((key) => {
        const match = /^annotations\[(\d+)\]\.(ax|ay)$/.exec(key);
        if (!match) return;
        const index = Number(match[1]);
        const geneIndex = labelledGenes[index];
        const annotation = el.layout && el.layout.annotations &&
          el.layout.annotations[index];
        if (geneIndex === undefined || !annotation) return;
        const offset = labelOffsets.get(geneIndex) ||
          { ax: annotation.ax, ay: annotation.ay };
        offset[match[2]] = event[key];
        labelOffsets.set(geneIndex, offset);
        touched = true;
      });
      // Some Plotly versions report the complete annotation array after a drag.
      if (!touched && Array.isArray(event.annotations)) {
        event.annotations.forEach((annotation, index) => {
          const geneIndex = labelledGenes[index];
          if (geneIndex === undefined || !annotation) return;
          labelOffsets.set(geneIndex, { ax: annotation.ax, ay: annotation.ay });
        });
      }
    });
  }

  renderPlot();
});
