import {
  CONTACT_LINKS,
  SIDE_PROJECTS,
  STUDIO_PROFILE,
  type StudioProject,
  type ZoneId,
} from '../data/studio';
import { StudioEngine } from './engine';

interface StudioPayload {
  projects: StudioProject[];
}

const VALID_MODALS = new Set<ZoneId>([
  'work',
  'ventures',
  'genomics',
  'stack',
  'about',
  'contact',
]);

function esc(str: string): string {
  return str
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function initStudioApp(): void {
  const dataEl = document.getElementById('studio-data');
  const canvas = document.getElementById('studio-canvas') as HTMLCanvasElement | null;
  if (!dataEl || !canvas) return;

  const payload: StudioPayload = JSON.parse(dataEl.textContent || '{"projects":[]}');
  const projects = payload.projects || [];

  // UI DOM Elements
  const hotTicks = document.getElementById('hot-ticks');
  const hotBox = document.getElementById('hot-box');
  const hotLabel = document.getElementById('hot-label');
  const avatarBubble = document.getElementById('avatar-bubble');
  const studioPinsEl = document.getElementById('studio-pins');
  const pinElements = new Map<string, HTMLButtonElement>();
  const hintEl = document.getElementById('studio-hint');
  const toastEl = document.getElementById('studio-toast');

  const btnDay = document.getElementById('tb-day') as HTMLButtonElement | null;
  const btnAudio = document.getElementById('tb-note') as HTMLButtonElement | null;
  const btnRest = document.getElementById('tb-rest') as HTMLButtonElement | null;
  const btnZoomIn = document.getElementById('zoom-in') as HTMLButtonElement | null;
  const btnZoomOut = document.getElementById('zoom-out') as HTMLButtonElement | null;
  const btnZoomReset = document.getElementById('zoom-reset') as HTMLButtonElement | null;

  const playerCard = document.getElementById('fx-player');
  const playerTime = document.getElementById('fx-player-time');
  const playerToggle = document.getElementById('fx-player-toggle') as HTMLButtonElement | null;

  const modalBackdrop = document.getElementById('studio-modal-backdrop');
  const modalKicker = document.getElementById('studio-modal-kicker');
  const modalTitle = document.getElementById('studio-modal-title');
  const modalSubtitle = document.getElementById('studio-modal-subtitle');
  const modalBody = document.getElementById('studio-modal-body');
  const modalClose = document.getElementById('studio-modal-close') as HTMLButtonElement | null;

  const navLinks = Array.from(
    document.querySelectorAll<HTMLAnchorElement>('.studio-nav-link')
  );
  const brandBtn = document.getElementById('studio-brand');
  const fallbackEl = document.getElementById('studio-webgl-fallback');

  let activeModal: ZoneId | null = null;
  let activeWorkFilter = 'all';
  let nightMode = false;
  let toastTimer: number | null = null;

  const showToast = (msg: string) => {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.setAttribute('data-visible', 'true');
    if (toastTimer !== null) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toastEl.removeAttribute('data-visible');
    }, 2800);
  };

  let isHoveringHotspot = false;

  const syncPinsVisibility = () => {
    studioPinsEl?.setAttribute(
      'data-hidden',
      String(Boolean(activeModal) || isHoveringHotspot)
    );
  };

  let engine: StudioEngine;
  try {
    engine = new StudioEngine(canvas, {
      onHoverChange: (entry, rect) => {
        if (!hotTicks || !hotBox || !hotLabel) return;
        isHoveringHotspot = Boolean(entry && rect && !activeModal);
        syncPinsVisibility();
        if (!entry || !rect || activeModal) {
          hotTicks.setAttribute('data-visible', 'false');
          return;
        }
        hotTicks.setAttribute('data-visible', 'true');
        hotBox.style.left = `${rect.left}px`;
        hotBox.style.top = `${rect.top}px`;
        hotBox.style.width = `${rect.width}px`;
        hotBox.style.height = `${rect.height}px`;
        hotLabel.innerHTML = `${esc(entry.label)}<span class="hot-label-sub">· ${esc(entry.subtitle)}</span>`;
      },
      onPinsUpdate: (pins) => {
        if (!studioPinsEl) return;
        for (const pin of pins) {
          let btn = pinElements.get(pin.id);
          if (!btn) {
            btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'studio-pin';
            btn.dataset.pinId = pin.id;
            btn.setAttribute('aria-label', `Open ${pin.label}`);
            btn.innerHTML = `<span class="studio-pin-pulse" aria-hidden="true"></span><span class="studio-pin-dot" aria-hidden="true"></span><span class="studio-pin-tag">${esc(pin.label)}</span>`;
            btn.addEventListener('click', (e) => {
              e.stopPropagation();
              if (VALID_MODALS.has(pin.id as ZoneId)) {
                openModal(pin.id as ZoneId, true);
              }
            });
            studioPinsEl.appendChild(btn);
            pinElements.set(pin.id, btn);
          }
          btn.style.left = `${pin.x}px`;
          btn.style.top = `${pin.y}px`;
        }
      },
      onSelectHotspot: (id) => {
        if (VALID_MODALS.has(id as ZoneId)) {
          openModal(id as ZoneId, true);
        }
      },
      onAvatarCaption: (text, pos) => {
        if (!avatarBubble) return;
        if (!text || !pos || activeModal) {
          avatarBubble.setAttribute('data-visible', 'false');
          return;
        }
        avatarBubble.textContent = text;
        avatarBubble.style.left = `${Math.min(Math.max(pos.x, 90), window.innerWidth - 90)}px`;
        avatarBubble.style.top = `${Math.max(pos.y - 8, 64)}px`;
        avatarBubble.setAttribute('data-visible', 'true');
      },
      onAudioState: (state) => {
        btnAudio?.setAttribute('aria-pressed', String(state.playing));
        if (playerCard) {
          playerCard.setAttribute('data-open', state.playing ? 'true' : 'false');
          playerCard.setAttribute('data-playing', String(state.playing));
        }
        if (playerTime) {
          playerTime.textContent = formatTimer(state.elapsedSeconds);
        }
        if (playerToggle) {
          playerToggle.textContent = state.playing ? 'Pause' : 'Play';
        }
      },
      onCameraChange: (zoom, isModified) => {
        if (btnZoomIn) btnZoomIn.disabled = zoom >= 2.18;
        if (btnZoomOut) btnZoomOut.disabled = zoom <= 0.74;
        if (btnZoomReset) btnZoomReset.hidden = !isModified;
      },
      onToast: showToast,
      onFirstInteract: () => {
        hintEl?.setAttribute('data-dismissed', 'true');
      },
    });
  } catch {
    if (fallbackEl) fallbackEl.hidden = false;
    return;
  }

  // ---- Modal Rendering ----
  function renderProjectCards(list: StudioProject[]): string {
    return list
      .map(
        (p) => `
      <a class="studio-card" href="${esc(p.href)}" ${
        p.external ? 'target="_blank" rel="noopener noreferrer"' : ''
      }>
        ${
          p.teaser
            ? `<img src="${esc(p.teaser)}" alt="" loading="lazy" class="h-24 w-full sm:h-24 sm:w-36 rounded-xl object-contain bg-white p-1 border border-black/10 shrink-0" />`
            : `<div class="h-24 w-full sm:w-36 rounded-xl border border-black/10 shrink-0 flex items-center justify-center font-mono text-xs" style="background: rgba(15,118,110,0.12); color: var(--studio-teal)">${esc(p.badge || 'LIVE SITE')}</div>`
        }
        <div class="min-w-0 flex-1">
          <div class="flex items-start justify-between gap-2">
            <h3 class="text-base font-semibold leading-snug">${esc(p.title)}</h3>
            ${
              p.external
                ? '<span class="font-mono text-[11px] shrink-0" style="color: var(--studio-accent)">External ↗</span>'
                : '<span class="font-mono text-[11px] shrink-0" style="color: var(--studio-faint)">Read case study →</span>'
            }
          </div>
          <p class="mt-1.5 text-sm leading-relaxed" style="color: var(--studio-muted)">${esc(p.excerpt)}</p>
        </div>
      </a>`
      )
      .join('');
  }

  function renderVentureCards(): string {
    return `
      <div class="grid gap-4 sm:grid-cols-2">
        ${SIDE_PROJECTS.map(
          (v) => `
          <div class="flex flex-col justify-between rounded-2xl p-5" style="border: 1px solid var(--studio-border); background: var(--studio-card)">
            <div>
              <div class="flex items-center justify-between gap-2">
                <span class="font-mono text-xs" style="color: var(--studio-teal)">${esc(v.domain)}</span>
                <span class="rounded-full px-2.5 py-0.5 text-[11px]" style="border: 1px solid var(--studio-border); color: var(--studio-muted)">${esc(v.badge)}</span>
              </div>
              <h3 class="mt-3 text-xl font-semibold" style="font-family: var(--font-serif)">${esc(v.title)}</h3>
              <p class="mt-2 text-sm leading-relaxed" style="color: var(--studio-muted)">${esc(v.excerpt)}</p>
            </div>
            <div class="mt-5 pt-3" style="border-top: 1px solid var(--studio-border)">
              <a href="${esc(v.url)}" target="_blank" rel="noopener noreferrer" class="studio-btn-primary">
                Visit
              </a>
            </div>
          </div>`
        ).join('')}
      </div>`;
  }

  function getFilteredProjects(filter: string): StudioProject[] {
    if (filter === 'all') return projects;
    if (filter === 'fhir') {
      return projects.filter((p) => p.zones.includes('fhir'));
    }
    if (filter === 'genomics') {
      return projects.filter(
        (p) => p.zones.includes('genomics') || p.zones.includes('microbiome')
      );
    }
    if (filter === 'immunology') {
      return projects.filter((p) => p.zones.includes('immunology'));
    }
    if (filter === 'cv') {
      return projects.filter((p) => p.zones.includes('cv'));
    }
    return projects;
  }

  function renderModalContent(zone: ZoneId): void {
    if (
      !modalKicker ||
      !modalTitle ||
      !modalSubtitle ||
      !modalBody
    ) {
      return;
    }

    if (zone === 'work') {
      modalKicker.textContent = 'Workstation';
      modalTitle.textContent = 'Bioinformatics & Products';
      modalSubtitle.textContent = '';

      const filters = [
        ['all', `All (${projects.length})`],
        ['fhir', 'Pathogen & FHIR'],
        ['immunology', 'Immunology & scRNA'],
        ['genomics', 'Genomics'],
        ['cv', 'Document AI'],
      ];

      const listHtml = `<div class="grid gap-3">${renderProjectCards(getFilteredProjects(activeWorkFilter))}</div>`;

      modalBody.innerHTML = `
        <div class="mb-4 flex flex-wrap gap-2">
          ${filters
            .map(
              ([id, label]) => `
            <button type="button" class="studio-chip" data-work-filter="${id}" data-active="${activeWorkFilter === id}">
              ${esc(label)}
            </button>`
            )
            .join('')}
        </div>
        ${listHtml}`;

      modalBody
        .querySelectorAll<HTMLButtonElement>('[data-work-filter]')
        .forEach((btn) => {
          btn.addEventListener('click', () => {
            activeWorkFilter = btn.dataset.workFilter || 'all';
            renderModalContent('work');
          });
        });
    } else if (zone === 'ventures') {
      modalKicker.textContent = 'Ventures Lounge';
      modalTitle.textContent = 'Clarus Healthcare & VisaSnap';
      modalSubtitle.textContent =
        'Independent software infrastructure and AI products extending genomic works.';
      modalBody.innerHTML = renderVentureCards();
    } else if (zone === 'genomics') {
      modalKicker.textContent = 'Sequencing Pod';
      modalTitle.textContent = 'Genomics & Nextflow Pipelines';
      modalSubtitle.textContent =
        'Reproducible bacterial and viral genome pipelines from raw sequencing reads to variant and lineage calls.';

      const matched = projects.filter((p) => p.zones.includes('genomics'));

      modalBody.innerHTML = `
        <div class="grid gap-3">
          ${renderProjectCards(matched)}
        </div>
        <div class="mt-5 flex justify-end">
          <button type="button" class="studio-btn-secondary" data-jump-zone="work">
            Browse all ${projects.length} projects →
          </button>
        </div>`;
    } else if (zone === 'stack') {
      modalKicker.textContent = 'Reference Library';
      modalTitle.textContent = 'Tools, Pipelines & Methods';
      modalSubtitle.textContent = '';
      modalBody.innerHTML = `
        <div class="grid gap-4 sm:grid-cols-2">
          ${STUDIO_PROFILE.stackGroups
            .map(
              (grp) => `
            <div class="rounded-2xl p-4" style="border: 1px solid var(--studio-border); background: var(--studio-card)">
              <h3 class="font-mono text-xs uppercase tracking-wider" style="color: var(--studio-accent)">${esc(grp.name)}</h3>
              <div class="mt-3 flex flex-wrap gap-2">
                ${grp.items
                  .map(
                    (item) =>
                      `<span class="rounded-full px-3 py-1 text-xs" style="border: 1px solid var(--studio-border)">${esc(item)}</span>`
                  )
                  .join('')}
              </div>
            </div>`
            )
            .join('')}
        </div>`;
    } else if (zone === 'about') {
      modalKicker.textContent = 'About';
      modalTitle.textContent = STUDIO_PROFILE.name;
      modalSubtitle.textContent = STUDIO_PROFILE.role;

      modalBody.innerHTML = `
        <p class="text-[15px] leading-relaxed">${esc(STUDIO_PROFILE.bio)}</p>
        <div class="mt-5 grid gap-3 sm:grid-cols-3">
          ${STUDIO_PROFILE.focusAreas
            .map(
              (a) => `
            <div class="rounded-2xl p-4" style="border: 1px solid var(--studio-border); background: var(--studio-card)">
              <h3 class="text-sm font-semibold">${esc(a.title)}</h3>
              <p class="mt-1.5 text-xs leading-relaxed" style="color: var(--studio-muted)">${esc(a.body)}</p>
            </div>`
            )
            .join('')}
        </div>
        <div class="mt-5 flex flex-wrap gap-3">
          <button type="button" class="studio-btn-primary" data-jump-zone="contact">Get in Touch</button>
        </div>`;
    } else if (zone === 'contact') {
      modalKicker.textContent = 'Meeting Room';
      modalTitle.textContent = 'Inquiries, Research & Collaboration';
      modalSubtitle.textContent =
        'Open to bioinformatics and applied AI collaborations.';

      modalBody.innerHTML = `
        <div class="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4 sm:p-5" style="border: 1px solid var(--studio-border); background: var(--studio-card)">
          <div>
            <p class="font-mono text-xs uppercase tracking-wider" style="color: var(--studio-teal)">Schedule a Call</p>
            <h3 class="mt-1 text-base font-semibold">15-Minute Intro Meeting</h3>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <button
              type="button"
              id="cal-book-btn"
              class="studio-btn-primary"
              data-cal-link="${esc(CONTACT_LINKS.calLink)}"
              data-cal-namespace="15min"
              data-cal-config='{"layout":"month_view","useSlotsViewOnSmallScreen":"true"}'
            >
              Book 15 minutes
            </button>
            <a
              href="${esc(CONTACT_LINKS.cal)}"
              target="_blank"
              rel="noopener noreferrer"
              class="studio-btn-secondary"
            >
              Open cal.com ↗
            </a>
          </div>
        </div>
        <div class="grid gap-4 sm:grid-cols-2">
          <div class="rounded-2xl p-5" style="border: 1px solid var(--studio-border); background: var(--studio-card)">
            <p class="font-mono text-xs uppercase tracking-wider" style="color: var(--studio-accent)">Direct Contact</p>
            <div class="mt-4 flex flex-wrap gap-2">
              <a href="mailto:${esc(CONTACT_LINKS.email)}" class="studio-btn-primary">Compose Email ↗</a>
            </div>
            <div class="mt-5 pt-4 flex flex-wrap gap-3 text-sm" style="border-top: 1px solid var(--studio-border)">
              <a href="${esc(CONTACT_LINKS.linkedin)}" target="_blank" rel="noopener noreferrer" class="underline underline-offset-4">LinkedIn ↗</a>
              <a href="${esc(CONTACT_LINKS.github)}" target="_blank" rel="noopener noreferrer" class="underline underline-offset-4">GitHub ↗</a>
            </div>
          </div>

          <form id="quick-note-form" class="rounded-2xl p-5 space-y-3" style="border: 1px solid var(--studio-border); background: var(--studio-card)">
            <p class="font-mono text-xs uppercase tracking-wider" style="color: var(--studio-accent)">Leave a Note</p>
            <input type="text" name="sender" required placeholder="Your name" class="w-full rounded-xl px-3 py-2 text-sm bg-transparent outline-none" style="border: 1px solid var(--studio-border)" />
            <textarea name="message" rows="3" required placeholder="Project or collaboration idea.." class="w-full rounded-xl px-3 py-2 text-sm bg-transparent outline-none resize-none" style="border: 1px solid var(--studio-border)"></textarea>
            <button type="submit" class="studio-btn-primary w-full justify-center">Send email</button>
          </form>
        </div>`;

      modalBody
        .querySelector('#cal-book-btn')
        ?.addEventListener('click', () => {
          window.setTimeout(() => {
            const hasModal = Boolean(document.querySelector('cal-modal-box'));
            const w = window as unknown as {
              Cal?: {
                ns?: Record<string, (...args: unknown[]) => void>;
              };
            };
            if (!hasModal && w.Cal?.ns?.['15min']) {
              w.Cal.ns['15min']('modal', {
                calLink: CONTACT_LINKS.calLink,
                config: {
                  layout: 'month_view',
                  useSlotsViewOnSmallScreen: 'true',
                },
              });
            }
          }, 80);
        });

      const form = modalBody.querySelector('#quick-note-form') as HTMLFormElement | null;
      form?.addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(form);
        const sender = String(fd.get('sender') || '').trim();
        const message = String(fd.get('message') || '').trim();
        const subject = encodeURIComponent(`Portfolio inquiry from ${sender}`);
        const body = encodeURIComponent(message);
        window.location.href = `mailto:${CONTACT_LINKS.email}?subject=${subject}&body=${body}`;
        showToast('Opening your email client...');
      });
    }

    // Bind any internal jump buttons
    modalBody
      .querySelectorAll<HTMLElement>('[data-jump-zone]')
      .forEach((btn) => {
        btn.addEventListener('click', () => {
          const target = btn.dataset.jumpZone as ZoneId;
          if (VALID_MODALS.has(target)) {
            openModal(target, true);
          }
        });
      });
  }

  function updateNavHighlight(zone: ZoneId | null): void {
    navLinks.forEach((link) => {
      const href = link.getAttribute('href') || '';
      const target = href.replace('#', '');
      link.setAttribute('data-active', String(zone === target));
    });
  }

  function openModal(zone: ZoneId, focusCamera = true): void {
    activeModal = zone;
    if (focusCamera) {
      engine.focusZone(zone);
    }
    renderModalContent(zone);
    modalBackdrop?.setAttribute('data-open', 'true');
    modalBackdrop?.setAttribute('aria-hidden', 'false');
    hotTicks?.setAttribute('data-visible', 'false');
    avatarBubble?.setAttribute('data-visible', 'false');
    syncPinsVisibility();
    updateNavHighlight(zone);

    const targetHash = `#${zone}`;
    if (window.location.hash !== targetHash) {
      history.replaceState(null, '', targetHash);
    }
    modalClose?.focus({ preventScroll: true });
  }

  function closeModal(): void {
    if (!activeModal) return;
    const wasContact = activeModal === 'contact';
    activeModal = null;
    modalBackdrop?.setAttribute('data-open', 'false');
    modalBackdrop?.setAttribute('aria-hidden', 'true');
    syncPinsVisibility();
    updateNavHighlight(null);
    if (window.location.hash) {
      history.replaceState(null, '', window.location.pathname);
    }
    if (wasContact) {
      showToast('Robin is getting to this next.');
    }
  }

  // ---- Controls & Keyboard Shortcuts ----
  const toggleDayNight = () => {
    nightMode = !nightMode;
    document.documentElement.setAttribute(
      'data-studio-mode',
      nightMode ? 'night' : 'day'
    );
    btnDay?.setAttribute('aria-pressed', String(nightMode));
    engine.setNightMode(nightMode);
    showToast(nightMode ? 'Night studio lighting.' : 'Daylight studio lighting.');
  };

  btnDay?.addEventListener('click', toggleDayNight);
  btnAudio?.addEventListener('click', () => void engine.toggleAudio());
  playerToggle?.addEventListener('click', () => void engine.toggleAudio());
  btnRest?.addEventListener('click', () => {
    const resting = engine.toggleRest();
    btnRest.setAttribute('aria-pressed', String(resting));
  });

  btnZoomIn?.addEventListener('click', () => engine.zoomIn());
  btnZoomOut?.addEventListener('click', () => engine.zoomOut());
  btnZoomReset?.addEventListener('click', () => engine.resetCamera());
  brandBtn?.addEventListener('click', () => openModal('about', true));

  modalClose?.addEventListener('click', closeModal);
  modalBackdrop?.addEventListener('click', (e) => {
    if (e.target === modalBackdrop) closeModal();
  });

  navLinks.forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const zone = (link.getAttribute('href') || '').replace('#', '') as ZoneId;
      if (VALID_MODALS.has(zone)) {
        if (activeModal === zone) {
          closeModal();
        } else {
          openModal(zone, true);
        }
      }
    });
  });

  window.addEventListener('hashchange', () => {
    const hashZone = window.location.hash.replace('#', '') as ZoneId;
    if (VALID_MODALS.has(hashZone)) {
      openModal(hashZone, true);
    } else if (!window.location.hash) {
      closeModal();
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && activeModal) {
      closeModal();
      return;
    }
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    if (e.key === '0') {
      engine.resetCamera();
    } else if (e.key.toLowerCase() === 'n') {
      toggleDayNight();
    } else if (e.key.toLowerCase() === 'm') {
      void engine.toggleAudio();
    }
  });

  // Open initial hash if navigated directly (e.g., /#ventures or /#work)
  const initialHash = window.location.hash.replace('#', '') as ZoneId;
  if (VALID_MODALS.has(initialHash)) {
    window.setTimeout(() => openModal(initialHash, true), 150);
  }
}
