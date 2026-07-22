// src/SidebarCard.ts
// ------------------------------------------------------------------------------------------
//  SIDEBAR-CARD (COMPONENT ONLY) - Original DBuit + Bobsilvio mod
//  OPTIMIZED VERSION - performance improvements
// ------------------------------------------------------------------------------------------

import { css, html, LitElement } from "lit-element";
import { moreInfo } from "card-tools/src/more-info";
import { hass, provideHass } from "card-tools/src/hass";
import { subscribeRenderTemplate } from "card-tools/src/templates";
// OPTIMIZED: Removed moment.js (-70KB), uses native Intl API
import { forwardHaptic, navigate, toggleEntity } from "custom-card-helpers";

import {
  setTopMenuVisible,
  getHeaderHeightPx,
  log2console,
  error2console,
  createElementFromHTML,
  perfMonitor
} from "./helpers";

export class SidebarCard extends LitElement {
  config: any;
  hass: any;
  renderCard: any;
  templateLines: any = [];
  clock = false;
  updateMenu = true;
  digitalClock = false;
  twelveHourVersion = false;
  digitalClockWithSeconds = false;
  period = false;
  date = false;
  dateFormat = "DD MMMM";
  topCard: any = null;
  topCardLocation = "below";
  firstBar: any = null;
  bottomCard: any = null;
  CUSTOM_TYPE_PREFIX = "custom:";

  _clockInterval: any = null;
  _dateInterval: any = null;
  _boundLocationChange: any;
  _intersectionObserver: IntersectionObserver | null = null; // OPTIMIZED: Pause clock when not visible
  _updateMenuTimeout: ReturnType<typeof setTimeout> | null = null; // OPTIMIZED: Debounce menu updates
  _lastActivePath = ""; // OPTIMIZED: Cache last path

  static get properties() {
    return {
      hass: {},
      config: {},
      active: {}
    };
  }

  constructor() {
    super();
    // OPTIMIZED: Debounce menu updates per evitare chiamate multiple durante navigazione
    this._boundLocationChange = () => {
      if (this._updateMenuTimeout) clearTimeout(this._updateMenuTimeout);
      this._updateMenuTimeout = setTimeout(() => this._updateActiveMenu(), 100);
    };
  }

  connectedCallback() {
    super.connectedCallback();
    window.addEventListener("location-changed", this._boundLocationChange);

    if (!this.config) return;

    // OPTIMIZED: Set up IntersectionObserver to pause clock when not visible
    this._setupVisibilityObserver();

    // OPTIMIZED: Clear existing intervals before creating new ones
    this._stopClock();
    this._stopDate();

    this._updateActiveMenu();
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    window.removeEventListener("location-changed", this._boundLocationChange);
    this._stopClock();
    this._stopDate();

    // Cleanup IntersectionObserver
    if (this._intersectionObserver) {
      this._intersectionObserver.disconnect();
      this._intersectionObserver = null;
    }
  }

  // OTTIMIZZATO: Osserva visibilità per pausare/riprendere clock
  private _setupVisibilityObserver() {
    if (!this.config.clock && !this.config.digitalClock && !this.config.date)
      return;

    this._intersectionObserver = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            // Visible: start clock/date
            if (this.config.clock || this.config.digitalClock) {
              this._startClock();
            }
            if (this.config.date) {
              this._startDate();
            }
          } else {
            // Not visible: stop clock/date to save resources
            this._stopClock();
            this._stopDate();
          }
        });
      },
      { threshold: 0.1 }
    );

    this._intersectionObserver.observe(this);
  }

  private _startClock() {
    if (this._clockInterval) {
      clearInterval(this._clockInterval); // Clear first
    }
    const self = this;
    self._runClock(); // Run immediately
    // OTTIMIZZATO: Usa timeout più preciso e riduce stress su Firefox
    this._clockInterval = setInterval(() => {
      if (self.isConnected) {
        // Check that it is still in the DOM
        self._runClock();
      } else {
        self._stopClock(); // Auto-pulizia
      }
    }, 997); // Evita allineamento con altri timer
  }

  private _stopClock() {
    if (this._clockInterval) {
      clearInterval(this._clockInterval);
      this._clockInterval = null;
    }
  }

  private _startDate() {
    if (this._dateInterval) {
      clearInterval(this._dateInterval); // Clear first
    }
    const self = this;
    self._runDate(); // Run immediately
    const inc = 1000 * 60 * 60; // 1 ora
    // OPTIMIZED: Check connection to avoid memory leaks
    this._dateInterval = setInterval(() => {
      if (self.isConnected) {
        self._runDate();
      } else {
        self._stopDate(); // Auto-pulizia
      }
    }, inc);
  }

  private _stopDate() {
    if (this._dateInterval) {
      clearInterval(this._dateInterval);
      this._dateInterval = null;
    }
  }

  render() {
    perfMonitor.start("sidebar-render");
    const sidebarMenu = this.config.sidebarMenu;
    const title = "title" in this.config ? this.config.title : false;
    const addStyle = "style" in this.config;
    const menuStyle = this.config.menuStyle || "list";

    this.clock = this.config.clock ? this.config.clock : false;
    this.digitalClock = this.config.digitalClock
      ? this.config.digitalClock
      : false;
    this.digitalClockWithSeconds = this.config.digitalClockWithSeconds
      ? this.config.digitalClockWithSeconds
      : false;
    this.twelveHourVersion = this.config.twelveHourVersion
      ? this.config.twelveHourVersion
      : false;
    this.period = this.config.period ? this.config.period : false;
    this.date = this.config.date ? this.config.date : false;
    this.dateFormat = this.config.dateFormat
      ? this.config.dateFormat
      : "DD MMMM";
    this.topCard = this.config.topCard ? this.config.topCard : null;
    this.topCardLocation =
      this.config.topCardLocation === "above" ? "above" : "below";
    this.firstBar = this.config.firstBar ? this.config.firstBar : null;
    this.bottomCard = this.config.bottomCard ? this.config.bottomCard : null;
    this.updateMenu = this.config.hasOwnProperty("updateMenu")
      ? this.config.updateMenu
      : true;

    return html`
      ${addStyle
        ? html`
            <style>
              ${this.config.style}
            </style>
          `
        : html``}

      <div class="sidebar-inner">
        ${(this.topCard && this.topCardLocation === "above") ||
        (!this.topCard && this.firstBar) ||
        (this.topCard && this.firstBar && this.topCardLocation === "below")
          ? html`
              <div class="top top-above"></div>
            `
          : html``}
        ${this.digitalClock
          ? html`
              <h1
                class="digitalClock${title ? " with-title" : ""}${this
                  .digitalClockWithSeconds
                  ? " with-seconds"
                  : ""}"
              ></h1>
            `
          : html``}
        ${this.clock
          ? html`
              <div class="clock">
                <div class="wrap">
                  <span class="hour"></span>
                  <span class="minute"></span>
                  <span class="second"></span>
                  <span class="dot"></span>
                </div>
              </div>
            `
          : html``}
        ${(this.topCard && this.topCardLocation === "below") ||
        (this.topCard && this.firstBar && this.topCardLocation === "above")
          ? html`
              <div class="top top-below"></div>
            `
          : html``}
        ${title
          ? html`
              <h1 class="title">${title}</h1>
            `
          : html``}
        ${this.date
          ? html`
              <h2 class="date"></h2>
            `
          : html``}
        ${sidebarMenu && sidebarMenu.length > 0
          ? html`
              <ul
                class="sidebarMenu
                ${menuStyle === "buttons" ? "sidebarMenu--buttons" : ""}
                ${menuStyle === "wide" ? "sidebarMenu--wide" : ""}
                ${menuStyle === "grid" ? "sidebarMenu--grid" : ""}"
              >
                ${(sidebarMenu || [])
                  .filter((item: any) =>
                    this._evaluateVisibleCondition(item.conditional, this.hass)
                  )
                  .map((sidebarMenuItem: any) => {
                    const isActive =
                      this._isMenuItemActive(sidebarMenuItem) ||
                      sidebarMenuItem.state &&
                      this.hass.states[sidebarMenuItem.state] &&
                      this.hass.states[sidebarMenuItem.state].state != "off" &&
                      this.hass.states[sidebarMenuItem.state].state !=
                        "unavailable";

                    const bg = sidebarMenuItem.background_color || "";
                    const iconColor = sidebarMenuItem.icon_color || "";

                    const styleStr = `
                      ${
                        bg
                          ? `--sidebar-button-bg:${bg};--sidebar-wide-bg:${bg};--sidebar-grid-bg:${bg};`
                          : ""
                      }
                      ${
                        iconColor
                          ? `--sidebar-button-icon-color:${iconColor};--sidebar-wide-icon-color:${iconColor};--sidebar-grid-icon-color:${iconColor};`
                          : ""
                      }
                    `;

                    // === STILE "buttons"
                    if (menuStyle === "buttons") {
                      const withLabel = this.config.showLabel === true;
                      return html`
                        <li
                          @click="${(ev: Event) => this._menuAction(ev)}"
                          class="sidebar-item-button ${withLabel
                            ? "sidebar-item-button--with-label"
                            : ""} ${isActive ? "active" : ""}"
                          data-type="${sidebarMenuItem.action}"
                          data-path="${sidebarMenuItem.navigation_path
                            ? sidebarMenuItem.navigation_path
                            : ""}"
                          data-menuitem="${JSON.stringify(sidebarMenuItem)}"
                          style="${styleStr}"
                        >
                          <div class="sidebar-icon-wrapper">
                            ${sidebarMenuItem.icon
                              ? html`
                                  <ha-icon
                                    class="sidebar-icon"
                                    icon="${sidebarMenuItem.icon}"
                                  ></ha-icon>
                                `
                              : html``}
                          </div>
                          ${withLabel
                            ? html`
                                <span class="sidebar-label"
                                  >${sidebarMenuItem.name}</span
                                >
                              `
                            : html``}
                        </li>
                      `;
                    }

                    // === STILE "wide"
                    if (menuStyle === "wide") {
                      return html`
                        <li
                          @click="${(ev: Event) => this._menuAction(ev)}"
                          class="sidebar-item-wide ${isActive ? "active" : ""}"
                          data-type="${sidebarMenuItem.action}"
                          data-path="${sidebarMenuItem.navigation_path
                            ? sidebarMenuItem.navigation_path
                            : ""}"
                          data-menuitem="${JSON.stringify(sidebarMenuItem)}"
                          style="${styleStr}"
                        >
                          ${sidebarMenuItem.icon
                            ? html`
                                <ha-icon
                                  class="sidebar-icon"
                                  icon="${sidebarMenuItem.icon}"
                                ></ha-icon>
                              `
                            : html``}
                          <span class="sidebar-label"
                            >${sidebarMenuItem.name}</span
                          >
                        </li>
                      `;
                    }

                    // === STILE "grid"
                    if (menuStyle === "grid") {
                      return html`
                        <li
                          @click="${(ev: Event) => this._menuAction(ev)}"
                          class="sidebar-item-grid ${isActive ? "active" : ""}"
                          data-type="${sidebarMenuItem.action}"
                          data-path="${sidebarMenuItem.navigation_path
                            ? sidebarMenuItem.navigation_path
                            : ""}"
                          data-menuitem="${JSON.stringify(sidebarMenuItem)}"
                          style="${styleStr}"
                        >
                          <div
                            class="sidebar-icon-wrapper sidebar-icon-wrapper-grid"
                          >
                            ${sidebarMenuItem.icon
                              ? html`
                                  <ha-icon
                                    class="sidebar-icon"
                                    icon="${sidebarMenuItem.icon}"
                                  ></ha-icon>
                                `
                              : html``}
                          </div>
                          <span class="sidebar-label"
                            >${sidebarMenuItem.name}</span
                          >
                        </li>
                      `;
                    }

                    // === Stile "list" originale (fallback)
                    return html`
                      <li
                        @click="${(ev: Event) => this._menuAction(ev)}"
                        class="${isActive ? "active" : ""}"
                        data-type="${sidebarMenuItem.action}"
                        data-path="${sidebarMenuItem.navigation_path
                          ? sidebarMenuItem.navigation_path
                          : ""}"
                        data-menuitem="${JSON.stringify(sidebarMenuItem)}"
                      >
                        <span>${sidebarMenuItem.name}</span>
                        ${sidebarMenuItem.icon
                          ? html`
                              <ha-icon
                                @click="${(ev: Event) => this._menuAction(ev)}"
                                icon="${sidebarMenuItem.icon}"
                              ></ha-icon>
                            `
                          : html``}
                      </li>
                    `;
                  })}
              </ul>
            `
          : html``}
        ${this.config.template
          ? html`
              <ul class="template">
                ${this.templateLines.map((line: any) => {
                  return html`
                    ${createElementFromHTML(line)}
                  `;
                })}
              </ul>
            `
          : html``}
        ${this.hass?.user?.is_admin
          ? html`
              <div class="settings-gear" @click="${this._openSettings}">
                <ha-icon icon="mdi:cog"></ha-icon>
              </div>
            `
          : html``}
        ${this.bottomCard
          ? html`
              <div class="bottom"></div>
            `
          : html``}
      </div>
    `;
    perfMonitor.end("sidebar-render");
  }

  _openSettings(ev: Event) {
    ev.stopPropagation();

    let editor = document.querySelector("sidebar-card-editor") as any;
    if (!editor) {
      editor = document.createElement("sidebar-card-editor");
      document.body.appendChild(editor);
    }

    const lovelace = (window as any).__sidebarCardLovelace;
    const sidebarConfig = JSON.parse(JSON.stringify(lovelace?.config?.sidebar ?? {}));
    const headerConfig = JSON.parse(JSON.stringify(lovelace?.config?.header ?? {}));

    editor.open(sidebarConfig, headerConfig, this.hass);
  }

  // OTTIMIZZATO: Usa codice più efficiente e chiaro
  _runClock() {
    perfMonitor.start("clock-update");
    const date = new Date();
    const hours = date.getHours();
    const minutes = date.getMinutes();
    const seconds = date.getSeconds();

    // Clock analogico
    if (this.clock) {
      const hourDeg = (hours % 12) * 30 + minutes * 0.5;
      const minuteDeg = minutes * 6;
      const secondDeg = seconds * 6;

      const hourEl = this.shadowRoot!.querySelector(".hour") as HTMLElement;
      const minuteEl = this.shadowRoot!.querySelector(".minute") as HTMLElement;
      const secondEl = this.shadowRoot!.querySelector(".second") as HTMLElement;

      if (hourEl) hourEl.style.transform = `rotate(${hourDeg}deg)`;
      if (minuteEl) minuteEl.style.transform = `rotate(${minuteDeg}deg)`;
      if (secondEl) secondEl.style.transform = `rotate(${secondDeg}deg)`;
    }

    // Clock digitale - OTTIMIZZATO: Usa Intl.DateTimeFormat invece di moment
    if (this.digitalClock) {
      const lang =
        (this.hass && this.hass.language) || navigator.language || "en";
      const options: Intl.DateTimeFormatOptions = {
        hour: "2-digit",
        minute: "2-digit",
        hour12: this.twelveHourVersion
      };

      if (this.digitalClockWithSeconds) {
        options.second = "2-digit";
      }

      const formatter = new Intl.DateTimeFormat(lang, options);
      let digitalTime = formatter.format(date);

      // Add AM/PM period when requested and not included by default
      if (this.twelveHourVersion && this.period) {
        const ampm = hours >= 12 ? "pm" : "am";
        if (
          !digitalTime.toLowerCase().includes("am") &&
          !digitalTime.toLowerCase().includes("pm")
        ) {
          digitalTime += " " + ampm;
        }
      }

      const digitalClockEl = this.shadowRoot!.querySelector(
        ".digitalClock"
      ) as HTMLElement;
      if (digitalClockEl) {
        digitalClockEl.textContent = digitalTime;
      }
    }
    perfMonitor.end("clock-update");
  }

  // OTTIMIZZATO: Usa Intl.DateTimeFormat invece di moment
  _runDate() {
    if (!this.shadowRoot) return;
    const dateEl = this.shadowRoot.querySelector(".date");
    if (!dateEl) return;

    const now = new Date();
    const lang =
      (this.hass && this.hass.language) || navigator.language || "en";

    // Converti formato moment in opzioni Intl
    // Es: "DD MMMM" -> { day: '2-digit', month: 'long' }
    const options: Intl.DateTimeFormatOptions = {};

    if (this.dateFormat.includes("DD")) {
      options.day = "2-digit";
    } else if (this.dateFormat.includes("D")) {
      options.day = "numeric";
    }

    if (this.dateFormat.includes("MMMM")) {
      options.month = "long";
    } else if (this.dateFormat.includes("MMM")) {
      options.month = "short";
    } else if (this.dateFormat.includes("MM")) {
      options.month = "2-digit";
    } else if (this.dateFormat.includes("M")) {
      options.month = "numeric";
    }

    if (this.dateFormat.includes("YYYY")) {
      options.year = "numeric";
    } else if (this.dateFormat.includes("YY")) {
      options.year = "2-digit";
    }

    const formatter = new Intl.DateTimeFormat(lang, options);
    (dateEl as HTMLElement).textContent = formatter.format(now);
  }

  updateSidebarSize() {
    const sidebarInner = this.shadowRoot?.querySelector(
      ".sidebar-inner"
    ) as HTMLElement | null;
    if (!sidebarInner || !this.config) return;

    const headerHeightPx = getHeaderHeightPx();

    sidebarInner.style.width = this.offsetWidth + "px";

    if (this.config.hideTopMenu) {
      setTopMenuVisible(false);

      sidebarInner.style.height = `${window.innerHeight}px`;
      sidebarInner.style.top = "0px";
    } else {
      setTopMenuVisible(true);

      sidebarInner.style.height = `calc(${window.innerHeight}px - ${headerHeightPx})`;
      sidebarInner.style.top = headerHeightPx;
    }
  }

  firstUpdated() {
    provideHass(this);

    const self = this;

    setTimeout(() => {
      self.updateSidebarSize();
      self._updateActiveMenu();
    }, 50);

    setTimeout(() => {
      self.updateSidebarSize();
    }, 350);

    // OTTIMIZZATO: Debounce sul resize per evitare lag
    let resizeTimeout: ReturnType<typeof setTimeout> | null = null;
    window.addEventListener(
      "resize",
      () => {
        if (resizeTimeout) clearTimeout(resizeTimeout);
        resizeTimeout = setTimeout(() => {
          self.updateSidebarSize();
        }, 100); // 100ms debounce
      },
      true
    );

    const aboveCard = this.topCard
      ? this.topCardLocation === "above"
        ? { config: this.topCard, key: "topCard" }
        : this.firstBar
          ? { config: this.firstBar, key: "firstBar" }
          : null
      : this.firstBar
        ? { config: this.firstBar, key: "firstBar" }
        : null;
    const belowCard = this.topCard
      ? this.topCardLocation === "below"
        ? { config: this.topCard, key: "topCard" }
        : this.firstBar
          ? { config: this.firstBar, key: "firstBar" }
          : null
      : null;

    if (aboveCard) this._attachCardSlot(aboveCard.config, ".top-above", aboveCard.key);
    if (belowCard) this._attachCardSlot(belowCard.config, ".top-below", belowCard.key);
    this._attachCardSlot(this.bottomCard, ".bottom", "bottomCard");
  }

  _attachCardSlot(slotConfig: any, selector: string, configKey: string) {
    if (!slotConfig) return;

    setTimeout(() => {
      let card: any;

      // Supporta entrambe le sintassi:
      // 1. Con cardOptions: { type: "...", cardOptions: { ... } }
      // 2. Normale: { type: "...", show_icon: false, ... }
      if (slotConfig.cardOptions) {
        // cardOptions syntax
        card = {
          type: slotConfig.type
        };
        card = Object.assign({}, card, slotConfig.cardOptions);
      } else {
        // Normal syntax - use the card directly
        card = slotConfig;
      }

      log2console("firstUpdated", `${configKey}: `, card);

      if (!card || typeof card !== "object" || !card.type) {
        error2console("firstUpdated", `${configKey} config error!`);
        return;
      }

      let tag = card.type;
      if (tag.startsWith(this.CUSTOM_TYPE_PREFIX)) {
        tag = tag.substr(this.CUSTOM_TYPE_PREFIX.length);
      } else {
        tag = `hui-${tag}-card`;
      }

      const section = this.shadowRoot!.querySelector(selector);
      if (!section) {
        error2console("firstUpdated", `${configKey} section not found`);
        return;
      }

      const createAndAttachCard = () => {
        const cardElement: any = document.createElement(tag);

        if (typeof cardElement.setConfig !== "function") {
          error2console(
            "firstUpdated",
            `Element "${tag}" for ${configKey} does not implement setConfig(). Check type "${card.type}".`
          );
          return;
        }

        cardElement.setConfig(card);
        cardElement.hass = hass();
        (section as HTMLElement).appendChild(cardElement);
        provideHass(cardElement);

        if (slotConfig.cardStyle && slotConfig.cardStyle !== "") {
          const style = slotConfig.cardStyle;
          let itterations = 0;
          const interval = setInterval(() => {
            if (cardElement && cardElement.shadowRoot) {
              window.clearInterval(interval);
              const styleElement = document.createElement("style");
              styleElement.innerHTML = style;
              cardElement.shadowRoot.appendChild(styleElement);
            } else if (++itterations === 10) {
              window.clearInterval(interval);
            }
          }, 100);
        }
      };

      if (customElements.get(tag)) {
        createAndAttachCard();
      } else {
        customElements
          .whenDefined(tag)
          .then(createAndAttachCard)
          .catch((err: any) => {
            error2console(
              "firstUpdated",
              `Error waiting for "${tag}" definition`,
              err
            );
          });
      }
    }, 2);
  }

  // OTTIMIZZATO: Cache path per evitare update inutili
  _updateActiveMenu() {
    if (!this.updateMenu) return;

    const currentPath = this._getCurrentPath();

    // Skip se stesso path
    if (currentPath === this._lastActivePath) return;

    // Remove active state from all items
    const menuItems = this.shadowRoot!.querySelectorAll(
      'ul.sidebarMenu li[data-type="navigate"]'
    );
    if (!menuItems.length) return;

    for (let i = 0; i < menuItems.length; i++) {
      (menuItems[i] as HTMLElement).classList.remove("active");
    }

    // Add active state to the current item
    for (let i = 0; i < menuItems.length; i++) {
      const item = menuItems[i] as HTMLElement;
      const itemPath = item.getAttribute("data-path") || "";
      if (this._pathsMatch(itemPath, currentPath)) {
        item.classList.add("active");
        break;
      }
    }

    this._lastActivePath = currentPath;
  }

  _getCurrentPath() {
    return window.location.pathname;
  }

  _normalizePath(path: string) {
    const cleanPath = (path || "").split("?")[0].split("#")[0];
    if (!cleanPath) return "";

    const normalized = cleanPath.startsWith("/") ? cleanPath : `/${cleanPath}`;
    return normalized.length > 1 ? normalized.replace(/\/+$/, "") : normalized;
  }

  _pathsMatch(menuPath: string, currentPath: string) {
    const normalizedMenuPath = this._normalizePath(menuPath);
    const normalizedCurrentPath = this._normalizePath(currentPath);

    if (normalizedMenuPath === normalizedCurrentPath) return true;

    return this._pathsMatchInitialView(
      normalizedMenuPath,
      normalizedCurrentPath
    );
  }

  _pathsMatchInitialView(menuPath: string, currentPath: string) {
    const currentParts = currentPath.split("/").filter(Boolean);
    if (currentParts.length !== 2 || currentParts[1] !== "0") return false;

    const dashboardPath = `/${currentParts[0]}`;
    if (menuPath === dashboardPath) return true;

    const menuParts = menuPath.split("/").filter(Boolean);
    return (
      menuParts.length === 2 &&
      menuParts[0] === currentParts[0] &&
      menuParts[1].toLowerCase() === "home"
    );
  }

  _isMenuItemActive(sidebarMenuItem: any) {
    if (!this.updateMenu || sidebarMenuItem.action !== "navigate") return false;
    return this._pathsMatch(
      sidebarMenuItem.navigation_path || "",
      this._getCurrentPath()
    );
  }

  _menuAction(ev: Event) {
    const target = ev.target as HTMLElement | null;
    if (!target) return;

    const li = target.closest("li[data-menuitem]") as HTMLElement | null;
    if (!li) return;

    const menuItemStr = li.getAttribute("data-menuitem");
    if (!menuItemStr) return;

    const menuItem = JSON.parse(menuItemStr);
    this._customAction(menuItem);
  }

  _evaluateVisibleCondition(
    template: string | undefined,
    hassObj: any
  ): boolean {
    if (!template) return true;

    const cleaned = template
      .trim()
      .replace(/^{{\s*|\s*}}$/g, "")
      .trim();

    try {
      const matchState = cleaned.match(
        /is_state\(['"]([^'"]+)['"],\s*['"]([^'"]+)['"]\)/
      );
      if (matchState) {
        const [, entityId, expected] = matchState;
        return hassObj.states[entityId]?.state === expected;
      }

      const matchAttr = cleaned.match(
        /is_state_attr\(['"]([^'"]+)['"],\s*['"]([^'"]+)['"],\s*['"]([^'"]+)['"]\)/
      );
      if (matchAttr) {
        const [, entityId, attr, expected] = matchAttr;
        return hassObj.states[entityId]?.attributes?.[attr] === expected;
      }

      const matchEquals = cleaned.match(
        /states\[['"]([^'"]+)['"]\]\s*==\s*['"]([^'"]+)['"]/
      );
      if (matchEquals) {
        const [, entityId, expected] = matchEquals;
        return hassObj.states[entityId]?.state === expected;
      }

      const numericMatch = cleaned.match(
        /states\[['"]([^'"]+)['"]\]\s*\|\s*(int|float)\s*([<>]=?|==)\s*([\d.]+)/
      );
      if (numericMatch) {
        const [, entityId, type, operator, thresholdStr] = numericMatch;
        const raw = hassObj.states[entityId]?.state;
        if (raw === undefined) return false;
        const num = type === "float" ? parseFloat(raw) : parseInt(raw, 10);
        const threshold = parseFloat(thresholdStr);

        switch (operator) {
          case ">":
            return num > threshold;
          case "<":
            return num < threshold;
          case ">=":
            return num >= threshold;
          case "<=":
            return num <= threshold;
          case "==":
            return num == threshold;
          default:
            return false;
        }
      }

      // eslint-disable-next-line no-console
      console.warn("sidebar-card: could not parse visible template:", cleaned);
      return true;
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error("sidebar-card: visible template evaluation error:", err);
      return true;
    }
  }

  _customAction(tapAction: any) {
    switch (tapAction.action) {
      case "more-info":
        if (tapAction.entity || tapAction.camera_image) {
          moreInfo(
            tapAction.entity ? tapAction.entity : tapAction.camera_image!
          );
        }
        break;

      case "navigate":
        if (tapAction.navigation_path) {
          navigate(window, tapAction.navigation_path);
        }
        break;

      case "url":
        if (tapAction.url_path) {
          window.open(tapAction.url_path);
        }
        break;

      case "toggle":
        if (tapAction.entity) {
          toggleEntity(this.hass, tapAction.entity!);
          forwardHaptic("success");
        }
        break;

      case "call-service": {
        if (!tapAction.service) {
          forwardHaptic("failure");
          return;
        }
        const [domain, service] = tapAction.service.split(".", 2);
        this.hass.callService(domain, service, tapAction.service_data);
        forwardHaptic("success");
        break;
      }

      case "service-js": {
        if (tapAction?.service) {
          try {
            const code = String(tapAction.service).replace(
              /^\[\[\[\s*|\s*\]\]\]$/g,
              ""
            );
            // eslint-disable-next-line no-new-func
            const func = new Function(code);
            func.call(this);
            forwardHaptic("success");
          } catch (_err) {
            forwardHaptic("failure");
          }
        } else {
          forwardHaptic("failure");
        }
        break;
      }

      case "toggle-sidebar": {
        try {
          const w = window as any;
          if (w && typeof w.silvioToggleHaSidebar === "function") {
            w.silvioToggleHaSidebar();
            forwardHaptic("success");
          } else {
            forwardHaptic("failure");
          }
        } catch (_err) {
          forwardHaptic("failure");
        }
        break;
      }

      case "toggle-topmenu": {
        try {
          const w = window as any;
          if (w && typeof w.silvioFlipTopMenu === "function") {
            w.silvioFlipTopMenu();
          }

          // fallback: toggle reale
          if (w && typeof w.silvioToggleTopMenu === "function") {
            w.silvioToggleTopMenu();
            forwardHaptic("success");
          } else {
            forwardHaptic("failure");
          }
        } catch (_err) {
          forwardHaptic("failure");
        }
        break;
      }
    }
  }

  setConfig(config: any) {
    this.config = config;

    if (this.config.template) {
      subscribeRenderTemplate(
        null,
        (res: any) => {
          const regex = /<(?:li|div)(?:\s+(?:class|id)\s*=\s*"([^"]*)")*\s*>([\s\S]*?)<\/(?:li|div)>/g;
          this.templateLines = res.match(regex).map((val: any) => val);
          this.requestUpdate();
        },
        {
          template: this.config.template,
          variables: { config: this.config },
          entity_ids: this.config.entity_ids
        }
      );
    }
  }

  getCardSize() {
    return 1;
  }

  static get styles() {
    return css`
      :host {
        width: 100%;
        height: 100%;
        display: flex;
        flex-direction: column;
        background-color: var(
          --sidebar-background,
          var(
            --paper-listbox-background-color,
            var(--primary-background-color, #fff)
          )
        );
      }
      .sidebar-inner {
        padding: 20px;
        display: flex;
        flex-direction: column;
        box-sizing: border-box;
        position: fixed;
        width: var(--sidebar-effective-width, 250px);
        max-width: 100%;
        height: 100vh;
        overflow: visible;
        transition: width 0.25s ease;
      }

      .sidebarMenu {
        list-style: none;
        margin: 20px 0;
        padding: 20px 0;
        border-top: 1px solid rgba(255, 255, 255, 0.2);
        border-bottom: 1px solid rgba(255, 255, 255, 0.2);
      }
      .sidebarMenu li {
        color: var(--sidebar-text-color, #000);
        position: relative;
        padding: 10px 20px;
        border-radius: 12px;
        font-size: 18px;
        line-height: 24px;
        font-weight: 300;
        white-space: normal;
        display: block;
        cursor: pointer;
      }
      .sidebarMenu li ha-icon {
        float: right;
        color: var(--sidebar-icon-color, #000);
      }
      .sidebarMenu li.active {
        color: var(--sidebar-selected-text-color);
      }
      .sidebarMenu li.active ha-icon {
        color: var(--sidebar-selected-icon-color, rgb(247, 217, 89));
      }
      .sidebarMenu li.active::before {
        content: "";
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background-color: var(--sidebar-selected-icon-color, #000);
        opacity: 0.12;
        border-radius: 12px;
      }
      h1 {
        margin-top: 0;
        margin-bottom: 20px;
        font-size: 32px;
        line-height: 32px;
        font-weight: 200;
        color: var(--sidebar-text-color, #000);
        cursor: default;
      }
      h1.digitalClock {
        font-size: 60px;
        line-height: 60px;
        cursor: default;
      }
      h1.digitalClock.with-seconds {
        font-size: 48px;
        line-height: 48px;
        cursor: default;
      }
      h1.digitalClock.with-title {
        margin-bottom: 0;
        cursor: default;
      }
      h2 {
        margin: 0;
        font-size: 26px;
        line-height: 26px;
        font-weight: 200;
        color: var(--sidebar-text-color, #000);
        cursor: default;
      }
      .template {
        margin: 0;
        padding: 0;
        list-style: none;
        color: var(--sidebar-text-color, #000);
      }

      .template li {
        display: block;
        color: inherit;
        font-size: 18px;
        line-height: 24px;
        font-weight: 300;
        white-space: normal;
      }

      .clock {
        margin: 20px 0;
        position: relative;
        padding-top: calc(100% - 10px);
        width: calc(100% - 10px);
        border-radius: 100%;
        background: var(--face-color, #fff);
        font-family: "Montserrat";
        border: 5px solid var(--face-border-color, #fff);
        box-shadow: inset 2px 3px 8px 0 rgba(0, 0, 0, 0.1);
      }

      .clock .wrap {
        overflow: hidden;
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        border-radius: 100%;
      }

      .clock .minute,
      .clock .hour {
        position: absolute;
        height: 28%;
        width: 6px;
        margin: auto;
        top: -27%;
        left: 0;
        bottom: 0;
        right: 0;
        background: var(--clock-hands-color, #000);
        transform-origin: bottom center;
        transform: rotate(0deg);
        box-shadow: 0 0 10px 0 rgba(0, 0, 0, 0.4);
        z-index: 1;
      }

      .clock .minute {
        position: absolute;
        height: 41%;
        width: 4px;
        top: -38%;
        left: 0;
        box-shadow: 0 0 10px 0 rgba(0, 0, 0, 0.4);
        transform: rotate(90deg);
      }

      .clock .second {
        position: absolute;
        top: -48%;
        height: 48%;
        width: 2px;
        margin: auto;
        left: 0;
        bottom: 0;
        right: 0;
        border-radius: 4px;
        background: var(--clock-seconds-hand-color, #ff4b3e);
        transform-origin: bottom center;
        transform: rotate(180deg);
        z-index: 1;
      }

      .clock .dot {
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        width: 12px;
        height: 12px;
        border-radius: 100px;
        background: var(--clock-middle-background, #fff);
        border: 2px solid var(--clock-middle-border, #000);
        border-radius: 100px;
        margin: auto;
        z-index: 1;
      }

      .bottom {
        display: flex;
        margin-top: auto;
      }

      /* Settings gear icon */
      .settings-gear {
        margin-top: auto;
        padding: 12px 0;
        cursor: pointer;
        opacity: 0.4;
        transition: opacity 0.2s ease;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .settings-gear:hover {
        opacity: 1;
      }
      .settings-gear ha-icon {
        color: var(--sidebar-icon-color, var(--secondary-text-color, #727272));
        --mdc-icon-size: 22px;
      }

      /* === STILE MENU "WIDE" === */

      .sidebarMenu.sidebarMenu--wide {
        border-top: none;
        border-bottom: none;
        margin: var(--sidebar-wide-margin-y, 16px) 0;
        padding: 0;
        display: flex;
        flex-direction: column;
        gap: var(--sidebar-wide-gap, 8px);
      }

      .sidebarMenu.sidebarMenu--wide li.sidebar-item-wide {
        padding: 0 var(--sidebar-wide-padding-x, 14px);
        margin: 0;
        width: 100%;
        height: var(--sidebar-wide-height, 48px);
        border-radius: var(--sidebar-wide-radius, 18px);
        display: flex;
        align-items: center;
        gap: var(--sidebar-wide-item-gap, 10px);
        cursor: pointer;
        background-color: var(
          --sidebar-wide-bg,
          var(--sidebar-button-bg, rgba(255, 255, 255, 0.18))
        );
        box-sizing: border-box;
        position: relative;
      }

      .sidebarMenu.sidebarMenu--wide li.sidebar-item-wide ha-icon.sidebar-icon {
        color: var(--sidebar-wide-icon-color, var(--sidebar-icon-color, #000));
        width: var(--sidebar-wide-icon-size, 22px);
        height: var(--sidebar-wide-icon-size, 22px);
        flex-shrink: 0;
      }

      .sidebarMenu.sidebarMenu--wide li.sidebar-item-wide .sidebar-label {
        font-size: var(--sidebar-wide-font-size, 14px);
        line-height: var(--sidebar-wide-line-height, 1.2);
        color: var(--sidebar-wide-text-color, #111111);
        font-weight: var(--sidebar-wide-font-weight, 500);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .sidebarMenu.sidebarMenu--wide li.sidebar-item-wide.active {
        position: relative;
        border: var(--sidebar-wide-active-border-width, 0px) solid
          var(--sidebar-wide-active-border-color, transparent);
        border-radius: var(--sidebar-wide-radius, 18px);
      }

      .sidebarMenu.sidebarMenu--wide li.sidebar-item-wide.active::before {
        content: "";
        position: absolute;
        inset: 0;
        border-radius: inherit;
        background-color: var(
          --sidebar-wide-active-bg,
          var(--sidebar-selected-bg, #111)
        );
        opacity: var(--sidebar-wide-active-opacity, 0.14);
        pointer-events: none;
      }

      .sidebarMenu.sidebarMenu--wide
        li.sidebar-item-wide.active
        ha-icon.sidebar-icon {
        color: var(
          --sidebar-wide-active-icon-color,
          var(--sidebar-selected-icon-color, rgb(247, 217, 89))
        );
        display: flex;
        align-items: center;
        justify-content: center;
        width: var(--sidebar-wide-active-icon-size, 26px) !important;
        height: var(--sidebar-wide-active-icon-size, 26px) !important;
        transform: none !important;
      }

      .sidebarMenu.sidebarMenu--wide
        li.sidebar-item-wide.active
        .sidebar-label {
        color: var(
          --sidebar-wide-active-text-color,
          var(--sidebar-wide-text-color, #111111)
        );
      }

      /* === STILE MENU "BUTTONS" === */

      .sidebarMenu.sidebarMenu--buttons {
        border-top: none;
        border-bottom: none;
        margin: var(--sidebar-button-margin-y, 16px) 0;
        padding: 0;
        display: flex;
        flex-direction: column;
        gap: var(--sidebar-button-gap, 8px);
        align-items: stretch;
      }

      .sidebarMenu.sidebarMenu--buttons li.sidebar-item-button {
        margin: 0;
        padding: 0;
        display: flex;
        align-items: center;
        gap: var(--sidebar-button-item-gap, 10px);
        cursor: pointer;
        box-sizing: border-box;
        position: relative;
        background: none;
        border-radius: 0;
      }

      .sidebarMenu.sidebarMenu--buttons
        li.sidebar-item-button:not(.sidebar-item-button--with-label) {
        width: var(--sidebar-button-size, 56px);
        height: var(--sidebar-button-size, 56px);
        justify-content: center;
        margin: 0 auto;
      }

      .sidebarMenu.sidebarMenu--buttons
        li.sidebar-item-button.sidebar-item-button--with-label {
        width: 100%;
        height: var(--sidebar-button-size, 56px);
        justify-content: flex-start;
        margin: 0;
      }

      .sidebarMenu.sidebarMenu--buttons
        li.sidebar-item-button
        .sidebar-icon-wrapper {
        width: var(--sidebar-button-box-size, 56px);
        height: var(--sidebar-button-box-size, 56px);
        border-radius: var(--sidebar-button-radius, 18px);
        display: flex;
        align-items: center;
        justify-content: center;
        background-color: var(--sidebar-button-bg, rgba(255, 255, 255, 0.18));
        flex-shrink: 0;
      }

      .sidebarMenu.sidebarMenu--buttons
        li.sidebar-item-button
        ha-icon.sidebar-icon {
        color: var(
          --sidebar-button-icon-color,
          var(--sidebar-icon-color, #000)
        );
        width: var(--sidebar-button-icon-size, 28px);
        height: var(--sidebar-button-icon-size, 28px);
        line-height: 0;
        margin: 0;
        display: flex;
        align-items: center;
        justify-content: center;
      }

      .sidebarMenu.sidebarMenu--buttons li.sidebar-item-button .sidebar-label {
        font-size: var(--sidebar-button-font-size, 13px);
        line-height: var(--sidebar-button-line-height, 1.2);
        color: var(
          --sidebar-button-text-color,
          var(--primary-text-color, #000)
        );
        font-weight: var(--sidebar-button-font-weight, 500);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .sidebarMenu.sidebarMenu--buttons li.sidebar-item-button.active::before {
        content: none !important;
      }

      .sidebarMenu.sidebarMenu--buttons
        li.sidebar-item-button.active
        .sidebar-icon-wrapper {
        border: var(--sidebar-button-active-border-width, 3px) solid
          var(--sidebar-button-active-border-color, #ffffff);
        box-sizing: border-box;
        box-shadow: 0 0 8px
          var(--sidebar-button-active-shadow-color, rgba(0, 0, 0, 0.18));
      }

      .sidebarMenu.sidebarMenu--buttons
        li.sidebar-item-button.active
        ha-icon.sidebar-icon {
        color: var(
          --sidebar-button-active-icon-color,
          var(--sidebar-selected-icon-color, rgb(247, 217, 89))
        );
      }

      .sidebarMenu.sidebarMenu--buttons
        li.sidebar-item-button.active
        .sidebar-label {
        color: var(
          --sidebar-button-active-text-color,
          var(--sidebar-button-text-color, var(--primary-text-color, #000))
        );
      }

      /* === STILE MENU "GRID" === */

      .sidebarMenu.sidebarMenu--grid {
        border: none;
        margin: var(--sidebar-grid-margin-y, 14px) 0;
        padding: 0;
        display: grid;
        grid-template-columns: repeat(
          var(--sidebar-grid-columns, 3),
          minmax(0, 1fr)
        );
        grid-auto-rows: var(--sidebar-grid-row-height, 96px);
        gap: var(--sidebar-grid-gap, 12px);
        max-height: calc(
          var(--sidebar-grid-row-height, 96px) * var(--sidebar-grid-rows, 2)
        );
        overflow-y: auto;
      }

      .sidebarMenu.sidebarMenu--grid li.sidebar-item-grid {
        width: 100%;
        height: 100%;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: flex-start;
        cursor: pointer;
        background: none;
        padding: var(--sidebar-grid-item-padding, 4px) 0 0;
        position: relative;
      }

      .sidebarMenu.sidebarMenu--grid
        li.sidebar-item-grid
        .sidebar-icon-wrapper {
        width: var(--sidebar-grid-box-size, 72px);
        height: var(--sidebar-grid-box-size, 72px);
        border-radius: var(--sidebar-grid-radius, 22px);
        display: flex;
        align-items: center;
        justify-content: center;
        background-color: var(
          --sidebar-grid-bg,
          var(--sidebar-button-bg, rgba(255, 255, 255, 0.15))
        );
        flex-shrink: 0;
      }

      .sidebarMenu.sidebarMenu--grid li.sidebar-item-grid ha-icon.sidebar-icon {
        --mdc-icon-size: var(--sidebar-grid-icon-size, 40px);
        width: var(--sidebar-grid-icon-size, 40px);
        height: var(--sidebar-grid-icon-size, 40px);
        line-height: 0;
        margin: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        color: var(--sidebar-grid-icon-color, var(--sidebar-icon-color, #000));
      }

      .sidebarMenu.sidebarMenu--grid li.sidebar-item-grid .sidebar-label {
        margin-top: var(--sidebar-grid-label-margin-top, 6px);
        font-size: var(--sidebar-grid-font-size, 11px);
        line-height: var(--sidebar-grid-line-height, 1.2);
        text-align: center;
        color: var(--sidebar-grid-text-color, var(--primary-text-color, #000));
        font-weight: var(--sidebar-grid-font-weight, 500);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .sidebarMenu.sidebarMenu--grid li.sidebar-item-grid.active::before {
        content: none !important;
      }

      .sidebarMenu.sidebarMenu--grid
        li.sidebar-item-grid.active
        .sidebar-icon-wrapper {
        box-shadow: 0 0 0 2px
          var(--sidebar-grid-active-border, rgba(255, 255, 255, 0.7));
        background-color: var(
          --sidebar-grid-active-bg,
          var(--sidebar-grid-bg, rgba(255, 255, 255, 0.25))
        );
      }

      .sidebarMenu.sidebarMenu--grid
        li.sidebar-item-grid.active
        ha-icon.sidebar-icon {
        color: var(
          --sidebar-grid-active-icon-color,
          var(--sidebar-selected-icon-color, rgb(247, 217, 89))
        );
      }

      .sidebarMenu.sidebarMenu--grid
        li.sidebar-item-grid.active
        .sidebar-label {
        color: var(
          --sidebar-grid-active-text-color,
          var(--sidebar-grid-text-color, var(--primary-text-color, #000))
        );
      }
    `;
  }
}
