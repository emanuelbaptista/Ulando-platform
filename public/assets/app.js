
(() => {
  'use strict';

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const root = document.documentElement;
  const themeBtn = $('#theme-toggle');
  const menuBtn = $('#menu-toggle');
  const nav = $('.nav');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // CONTACTO OFICIAL DA ULANDU
  const WHATSAPP_NUMBER = '244929520625';

  const whatsappUrl = (message = 'Olá, gostaria de entrar em contacto com a Ulandu.') =>
    `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;

  const generalWhatsAppUrl = whatsappUrl(
    'Olá, gostaria de obter informações sobre os serviços da Ulandu.'
  );

  // Redireciona ligações antigas para contacto.html para o WhatsApp oficial.
  const redirectContactLinks = (scope = document) => {
    $$('a[href]', scope).forEach(link => {
      const href = link.getAttribute('href') || '';

      if (/(^|\/)contacto\.html(?:[?#].*)?$/i.test(href)) {
        link.href = generalWhatsAppUrl;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
      }
    });
  };

  redirectContactLinks();

  // ==========================================
  // TEMA CLARO E ESCURO
  // ==========================================

  let savedTheme = null;

  try {
    savedTheme = window.localStorage.getItem('ulandu-theme');
  } catch (_) {}

  if (savedTheme === 'light' || savedTheme === 'dark') {
    root.dataset.theme = savedTheme;
  }

  let savedBrandSettings = {};

  const updateThemeControl = () => {
    const light = root.dataset.theme === 'light';

    $$('.brand-logo').forEach(img => {
      img.src = (light ? savedBrandSettings.logo_light : savedBrandSettings.logo_dark) ||
        (light ? '/assets/images/ulandu-logo-color.png' : '/assets/images/ulandu-logo-white.png');
    });

    const icon = $('.theme-icon', themeBtn || document);

    if (icon) {
      icon.className = light
        ? 'fa-solid fa-sun theme-icon'
        : 'fa-solid fa-moon theme-icon';

      icon.textContent = '';
    }

    if (themeBtn) {
      themeBtn.setAttribute(
        'aria-label',
        light ? 'Mudar para tema escuro' : 'Mudar para tema claro'
      );

      themeBtn.title = light
        ? 'Mudar para tema escuro'
        : 'Mudar para tema claro';
    }
  };

  const applyBrandSettings = settings => {
    savedBrandSettings = settings || {};
    updateThemeControl();
  };

  fetch('/api/brand-settings')
    .then(response => response.ok ? response.json() : {})
    .then(applyBrandSettings)
    .catch(() => updateThemeControl());

  // ==========================================
  // MENU DE NAVEGAÇÃO
  // ==========================================

  let backdrop = $('.nav-backdrop');

  if (!backdrop) {
    backdrop = document.createElement('div');
    backdrop.className = 'nav-backdrop';
    backdrop.setAttribute('aria-hidden', 'true');
    document.body.append(backdrop);
  }

  const closeMoreMenu = () => {
    $$('.nav-dropdown.dropdown-open').forEach(wrap => {
      wrap.classList.remove('dropdown-open');

      wrap.querySelector(':scope > button')
        ?.setAttribute('aria-expanded', 'false');
    });
  };

  const closeMenu = () => {
    nav?.classList.remove('open');

    document.body.classList.remove('menu-panel-open');
    backdrop.classList.remove('visible');

    document.body.style.overflow = '';
    document.documentElement.style.overflow = '';

    menuBtn?.setAttribute('aria-expanded', 'false');
    menuBtn?.setAttribute('aria-label', 'Abrir menu');
    menuBtn?.setAttribute('title', 'Abrir menu');

    closeMoreMenu();
  };

  const openMenu = () => {
    if (!nav) return;

    nav.classList.add('open');

    document.documentElement.classList.add('menu-panel-open');
    document.body.classList.add('menu-panel-open');

    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    backdrop.classList.add('visible');

    menuBtn?.setAttribute('aria-expanded', 'true');
    menuBtn?.setAttribute('aria-label', 'Fechar menu');
    menuBtn?.setAttribute('title', 'Fechar menu');
  };

  menuBtn?.addEventListener('click', event => {
    event.preventDefault();

    if (nav?.classList.contains('open')) {
      closeMenu();
    } else {
      openMenu();
    }
  });

  backdrop.addEventListener('click', closeMenu);

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      closeMenu();
      closeMoreMenu();
    }
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 1180) closeMenu();
  });

  document.addEventListener('click', event => {
    const moreButton = event.target.closest('.nav-dropdown > button');

    if (moreButton) {
      event.preventDefault();
      event.stopPropagation();

      const wrap = moreButton.closest('.nav-dropdown');
      if (!wrap) return;

      const isOpen = wrap.classList.contains('dropdown-open');

      closeMoreMenu();

      if (!isOpen) {
        wrap.classList.add('dropdown-open');
        moreButton.setAttribute('aria-expanded', 'true');
      }

      return;
    }

    const closeMoreButton = event.target.closest('.dropdown-close');

    if (closeMoreButton) {
      event.preventDefault();
      closeMoreMenu();
      return;
    }

    if (!event.target.closest('.nav-dropdown')) {
      closeMoreMenu();
    }

    const navLink = event.target.closest('.nav a');

    if (navLink) closeMenu();
  });

  // ==========================================
  // NAVEGAÇÃO DINÂMICA
  // ==========================================

  fetch('/api/navigation')
    .then(response => response.ok ? response.json() : [])
    .then(items => {
      if (!Array.isArray(items) || !items.length || !nav) return;

      const dropdownItems = items.filter(item => item.menu_group === 'more');
      const visibleItems = items.filter(item => item.menu_group !== 'more');

      nav.replaceChildren();

      const makeLink = item => {
        const link = document.createElement('a');

        const isContact = /(?:^|\/)contacto\.html(?:[?#].*)?$/i
          .test(String(item.href || ''));

        link.href = isContact ? generalWhatsAppUrl : item.href;
        link.textContent = item.label;

        if (isContact) {
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
        }

        return link;
      };

      visibleItems.forEach(item => nav.append(makeLink(item)));

      if (dropdownItems.length) {
        const wrap = document.createElement('div');
        wrap.className = 'nav-dropdown';

        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = 'Mais ▾';
        button.setAttribute('aria-expanded', 'false');
        button.setAttribute('aria-haspopup', 'true');

        const menu = document.createElement('div');
        menu.className = 'dropdown-menu';

        dropdownItems.forEach(item => menu.append(makeLink(item)));

        const closeButton = document.createElement('button');
        closeButton.type = 'button';
        closeButton.className = 'dropdown-close';

        closeButton.innerHTML =
          'Fechar menu <i class="fa-solid fa-xmark"></i>';

        menu.append(closeButton);
        wrap.append(button, menu);
        nav.append(wrap);
      }

      const currentFile = location.pathname.split('/').pop() || 'index.html';

      $$('a[href]', nav).forEach(link => {
        try {
          const target = new URL(link.getAttribute('href'), location.href);

          if (
            target.origin === location.origin &&
            target.pathname.split('/').pop() === currentFile
          ) {
            link.classList.add('active');

            if (link.closest('.dropdown-menu')) {
              link.closest('.nav-dropdown')?.classList.add('has-active');
            }
          }
        } catch (_) {}
      });
    })
    .catch(() => {});

  // ==========================================
  // ALTERAR TEMA
  // ==========================================

  themeBtn?.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';

    try {
      window.localStorage.setItem('ulandu-theme', root.dataset.theme);
    } catch (_) {}

    updateThemeControl();
  });

  updateThemeControl();

  // ==========================================
  // NAVEGAÇÃO ENTRE PÁGINAS
  // ==========================================

  const currentFile = location.pathname.split('/').pop() || 'index.html';

  $$('a[href]').forEach(link => {
    const href = link.getAttribute('href');

    if (!href) return;

    try {
      const target = new URL(href, location.href);

      if (
        target.origin === location.origin &&
        target.pathname.split('/').pop() === currentFile
      ) {
        link.classList.add('active');

        if (link.closest('.dropdown-menu')) {
          link.closest('.nav-dropdown')?.classList.add('has-active');
        }
      }
    } catch (_) {}

    link.addEventListener('click', event => {
      closeMenu();

      const raw = link.getAttribute('href');

      if (
        !raw ||
        raw.startsWith('#') ||
        link.target === '_blank' ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.altKey
      ) return;

      let target;

      try {
        target = new URL(raw, location.href);
      } catch (_) {
        return;
      }

      if (
        target.origin !== location.origin ||
        (target.pathname === location.pathname && target.search === location.search)
      ) return;

      if (reduceMotion || (!document.startViewTransition && !document.body.animate)) return;

      event.preventDefault();
      document.body.classList.add('page-leaving');

      window.setTimeout(() => {
        location.href = target.href;
      }, 170);
    });
  });

  document.body.classList.add('page-enter');

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      document.body.classList.add('page-entered');
    });
  });

  window.addEventListener('pageshow', () => {
    document.body.classList.remove('page-leaving');
    document.body.classList.add('page-entered');
  });

  // ==========================================
  // ANIMAÇÕES DE ENTRADA
  // ==========================================

  const observer = 'IntersectionObserver' in window
    ? new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            observer.unobserve(entry.target);
          }
        });
      }, {
        threshold: .10,
        rootMargin: '0px 0px -20px 0px'
      })
    : null;

  $$('.reveal').forEach(element => {
    if (observer) {
      observer.observe(element);
    } else {
      element.classList.add('visible');
    }
  });

  // ==========================================
  // LOGÓTIPOS
  // ==========================================

  $$('.brand-logo').forEach(img => {
    img.addEventListener('error', () => {
      img.hidden = true;

      const fallback = img.nextElementSibling;

      if (fallback?.classList.contains('brand-mark-fallback')) {
        fallback.style.display = 'grid';
      }
    }, { once: true });
  });

  $$('img:not(.brand-logo)').forEach(img => {
    img.addEventListener('error', () => {
      if (!img.dataset.localFallback) {
        img.dataset.localFallback = '1';
        img.src = new URL('assets/images/comunicacao.svg', document.baseURI).href;
      }
    }, { once: true });
  });

  // ==========================================
  // CONTEÚDOS DINÂMICOS
  // ==========================================

  const escapeText = value => String(value || '').trim();

  const observerForContent = 'IntersectionObserver' in window
    ? new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            observerForContent.unobserve(entry.target);
          }
        });
      }, { threshold: .1 })
    : null;

  const makeContentCard = item => {
    const article = document.createElement('article');

    article.className = 'card reveal';
    article.style.overflow = 'hidden';
    article.style.display = 'flex';
    article.style.flexDirection = 'column';

    if (
      item.media_url &&
      (/\.(mp4|webm)(\?|$)/i.test(item.media_url) ||
       /^data:video\//i.test(item.media_url))
    ) {
      const video = document.createElement('video');

      video.controls = true;
      video.preload = 'metadata';
      video.playsInline = true;
      video.src = item.media_url;
      video.style.width = '100%';
      video.style.aspectRatio = '16/9';
      video.style.objectFit = 'cover';

      article.append(video);

    } else if (item.image && item.image.trim() !== '') {
      const imageWrap = document.createElement('div');

      imageWrap.className = 'card-image';
      imageWrap.style.width = '100%';
      imageWrap.style.height = 'auto';
      imageWrap.style.maxHeight = '420px';
      imageWrap.style.overflow = 'hidden';
      imageWrap.style.position = 'relative';
      imageWrap.style.backgroundColor = '#0b1329';
      imageWrap.style.display = 'flex';
      imageWrap.style.alignItems = 'center';
      imageWrap.style.justifyContent = 'center';

      const bgBlur = document.createElement('div');

      bgBlur.style.position = 'absolute';
      bgBlur.style.inset = '0';
      bgBlur.style.backgroundImage = `url(${item.image})`;
      bgBlur.style.backgroundSize = 'cover';
      bgBlur.style.backgroundPosition = 'center';
      bgBlur.style.filter = 'blur(16px) brightness(0.5)';
      bgBlur.style.transform = 'scale(1.15)';

      imageWrap.append(bgBlur);

      const img = document.createElement('img');

      img.loading = 'lazy';
      img.alt = escapeText(item.title) || 'Imagem da publicação';
      img.src = item.image;
      img.style.position = 'relative';
      img.style.width = '100%';
      img.style.height = 'auto';
      img.style.maxHeight = '420px';
      img.style.objectFit = 'contain';
      img.style.zIndex = '1';
      img.style.display = 'block';

      img.addEventListener('error', () => {
        if (!img.dataset.fallback) {
          img.dataset.fallback = '1';
          bgBlur.remove();
          img.src = 'assets/images/comunicacao.svg';
        }
      }, { once: true });

      imageWrap.append(img);
      article.append(imageWrap);
    }

    const body = document.createElement('div');

    body.className = 'card-body';
    body.style.padding = '16px';
    body.style.display = 'flex';
    body.style.flexDirection = 'column';
    body.style.gap = '6px';

    if (item.category) {
      const tag = document.createElement('span');

      tag.className = 'tag';
      tag.textContent = escapeText(item.category);

      body.append(tag);
    }

    const title = document.createElement('h3');

    title.textContent = escapeText(item.title) || 'Conteúdo Ulandu';
    title.style.margin = '0 0 2px 0';

    body.append(title);

    if (item.summary) {
      const summary = document.createElement('p');

      summary.textContent = escapeText(item.summary);
      summary.style.margin = '0';

      body.append(summary);
    }

    if (item.body) {
      const details = document.createElement('details');
      details.style.marginTop = '4px';

      const summaryLabel = document.createElement('summary');

      summaryLabel.textContent = 'Ver mais...';
      summaryLabel.style.cursor = 'pointer';

      const description = document.createElement('p');

      description.textContent = escapeText(item.body);
      description.style.marginTop = '6px';

      details.append(summaryLabel, description);
      body.append(details);
    }

    if (
      item.media_url &&
      !(/\.(mp4|webm)(\?|$)/i.test(item.media_url) ||
        /^data:video\//i.test(item.media_url))
    ) {
      const media = document.createElement('a');

      media.className = 'text-link';
      media.href = item.media_url;
      media.target = '_blank';
      media.rel = 'noopener noreferrer';

      media.innerHTML =
        'Ver vídeo / publicação <i class="fa-solid fa-arrow-up-right-from-square"></i>';

      media.style.marginTop = '4px';

      body.append(media);
    }

    article.append(body);

    if (observerForContent) {
      observerForContent.observe(article);
    } else {
      article.classList.add('visible');
    }

    return article;
  };

  const contentTargets = [
    { selector: '#latest-news', type: 'news', limit: 3 },
    { selector: '#latest-projects', type: 'project', limit: 3 },
    { selector: '#latest-media', type: 'media', limit: 3 },
    { selector: '#page-content-news', type: 'news', limit: 1000 },
    { selector: '#page-content-project', type: 'project', limit: 1000 },
    { selector: '#page-content-blog', type: 'blog', limit: 1000 },
    { selector: '#page-content-media', type: 'media', limit: 1000 }
  ];

  const showEmptyContent = target => {
    target.replaceChildren();

    const empty = document.createElement('div');

    empty.className = 'empty-state';

    empty.textContent =
      'Ainda não há publicações. Novos conteúdos serão apresentados aqui quando forem publicados pela administração.';

    target.append(empty);
  };

  const loadLocalPublishedContent = (selector, type) => {
    const target = $(selector);

    if (!target) return;

    try {
      const items = JSON.parse(
        localStorage.getItem('ulandu-local-content-v1') || '[]'
      ).filter(item =>
        item.type === type &&
        (item.published === true ||
         item.published === 1 ||
         item.published === '1')
      );

      if (items.length) {
        target.replaceChildren(
          ...items
            .slice(0, selector.startsWith('#latest-') ? 3 : items.length)
            .map(makeContentCard)
        );
      } else {
        showEmptyContent(target);
      }

    } catch (_) {
      showEmptyContent(target);
    }
  };

  if (location.protocol === 'file:') {
    contentTargets.forEach(({ selector, type }) => {
      loadLocalPublishedContent(selector, type);
    });

  } else {
    contentTargets.forEach(({ selector, type }) => {
      const target = $(selector);

      if (!target) return;

      showEmptyContent(target);

      fetch(`/api/content?type=${encodeURIComponent(type)}`, {
        headers: { Accept: 'application/json' }
      })
        .then(response => {
          if (!response.ok) throw new Error('API indisponível');
          return response.json();
        })
        .then(items => {
          if (!Array.isArray(items) || !items.length) {
            showEmptyContent(target);
            return;
          }

          const targetConfig = contentTargets.find(
            item => item.selector === selector
          );

          target.replaceChildren(
            ...items
              .slice(0, targetConfig?.limit || 3)
              .map(makeContentCard)
          );
        })
        .catch(() => showEmptyContent(target));
    });
  }

  // ==========================================
  // FILTROS DE CONTEÚDO
  // ==========================================

  $$('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      $$('.filter-btn').forEach(other => {
        other.classList.toggle('active', other === btn);
      });

      const filter = btn.dataset.filter || 'all';

      $$('.filterable').forEach(item => {
        item.classList.toggle(
          'hidden',
          filter !== 'all' && item.dataset.category !== filter
        );
      });
    });
  });

  // ==========================================
  // FORMULÁRIO DE CONTACTO
  // ==========================================

  const contactForm = $('#contact-form');

  contactForm?.addEventListener('submit', event => {
    event.preventDefault();

    const msg = $('#form-message');
    const name = $('#name')?.value.trim() || '';
    const email = $('#email')?.value.trim() || '';
    const subject = $('#subject')?.value || 'Contacto através do website';
    const message = $('#message')?.value.trim() || '';

    const body =
      `Nome: ${name}\nEmail: ${email}\nAssunto: ${subject}\n\nMensagem:\n${message}`;

    const mailto =
      `mailto:ulandu23@gmail.com?subject=${encodeURIComponent('[Website Ulandu] ' + subject)}&body=${encodeURIComponent(body)}`;

    if (msg) {
      msg.replaceChildren();

      msg.append(document.createTextNode('A mensagem está pronta. '));

      const link = document.createElement('a');

      link.href = mailto;
      link.textContent = 'Abrir a aplicação de email para enviar';

      msg.append(link, document.createTextNode('.'));
    }
  });

  // ==========================================
  // ACADEMIA ULANDU — NOVE CURSOS
  // ==========================================

  const courseList = $('#course-list');

  const academyCourses = [
    {
      title: 'Comunicação e Sustentabilidade',
      category: 'Certificação INEFOP',
      description: 'Aprenda a comunicar práticas de responsabilidade social, ambiental e institucional de forma estratégica e ética.'
    },
    {
      title: 'Comunicação Institucional e Assessoria de Imprensa',
      category: 'Certificação INEFOP',
      description: 'Desenvolva competências em relações com a imprensa, produção de comunicados e gestão da imagem institucional.'
    },
    {
      title: 'Comunicação Pública e Relações Governamentais',
      category: 'Certificação INEFOP',
      description: 'Conheça estratégias de comunicação pública, transparência e relacionamento com instituições governamentais.'
    },
    {
      title: 'Ética, Deontologia e Legislação na Comunicação',
      category: 'Certificação INEFOP',
      description: 'Compreenda os princípios éticos, legais e de responsabilidade social que orientam a comunicação e o jornalismo.'
    },
    {
      title: 'Jornalismo Radiofónico',
      category: 'Certificação INEFOP',
      description: 'Aprenda técnicas de locução, entrevistas, reportagem, produção radiofónica e apresentação de programas.'
    },
    {
      title: 'Liderança e Comunicação Executiva',
      category: 'Certificação INEFOP',
      description: 'Desenvolva competências de comunicação estratégica, influência, liderança e gestão eficaz de equipas.'
    },
    {
      title: 'Media Training para Líderes e Porta-Vozes',
      category: 'Certificação INEFOP',
      description: 'Prepare-se para entrevistas, intervenções públicas e gestão de situações de crise nos meios de comunicação.'
    },
    {
      title: 'Oratória',
      category: 'Certificação INEFOP',
      description: 'Melhore a expressão verbal, a confiança e a capacidade de apresentar ideias e discursos em público.'
    },
    {
      title: 'Comunicação Não-Violenta nas Organizações',
      category: 'Certificação INEFOP',
      description: 'Aprenda a promover relações profissionais mais empáticas, colaborativas e eficazes na resolução de conflitos.'
    }
  ];

  // Mantém a referência para eventuais elementos antigos da inscrição.
  const modal = $('#enrolment-modal');

  const openEnrolment = () => {
    modal?.classList.remove('hidden');
    $('#enrol-name')?.focus();
  };

  const renderCourses = () => {
    if (!courseList) return;

    const query = ($('#course-search')?.value || '')
      .trim()
      .toLowerCase();

    const filtered = academyCourses.filter(course =>
      `${course.title} ${course.description} ${course.category}`
        .toLowerCase()
        .includes(query)
    );

    courseList.replaceChildren();

    filtered.forEach(course => {
      const card = document.createElement('article');

      card.className = 'course-card panel reveal';

      const tag = document.createElement('span');

      tag.className = 'tag';
      tag.textContent = course.category || 'Formação certificada';

      const title = document.createElement('h3');

      title.textContent = course.title;

      const description = document.createElement('p');

      description.textContent = course.description;

      const button = document.createElement('a');

      button.className = 'btn btn-primary course-contact';

      button.href = whatsappUrl(
        `Olá, gostaria de obter informações sobre o curso "${course.title}" da Academia Ulandu, incluindo próximas datas, duração e condições de inscrição.`
      );

      button.target = '_blank';
      button.rel = 'noopener noreferrer';

      button.innerHTML =
        '<i class="fa-brands fa-whatsapp" aria-hidden="true"></i> Contactar pelo WhatsApp';

      button.setAttribute(
        'aria-label',
        `Contactar a Ulandu pelo WhatsApp sobre ${course.title}`
      );

      card.append(tag, title, description, button);

      courseList.append(card);

      if (observerForContent) {
        observerForContent.observe(card);
      } else {
        card.classList.add('visible');
      }
    });

    $('#course-empty')?.classList.toggle(
      'hidden',
      filtered.length !== 0
    );
  };

  function loadCourses() {
    if (!courseList) return;

    renderCourses();
  }

  $('#course-search')?.addEventListener('input', renderCourses);

  loadCourses();

  // ==========================================
  // COMPATIBILIDADE COM MODAIS ANTIGOS
  // ==========================================

  if (location.hash === '#enrolment-modal') {
    openEnrolment();
  }

  $('#open-enrolment')?.addEventListener('click', openEnrolment);

  $('#close-enrolment')?.addEventListener('click', () => {
    modal?.classList.add('hidden');
  });

  modal?.addEventListener('click', event => {
    if (event.target === modal) {
      modal.classList.add('hidden');
    }
  });

  $$('a[href="academia.html#enrolment-modal"]').forEach(link => {
    link.addEventListener('click', event => {
      if (location.pathname.endsWith('academia.html')) {
        event.preventDefault();
        openEnrolment();
      }
    });
  });

  // Formulário antigo: mantido por compatibilidade.
  $('#enrolment-form')?.addEventListener('submit', async event => {
    event.preventDefault();

    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());
    const msg = $('#enrolment-message');

    try {
      const response = await fetch('/api/course-registrations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || 'Não foi possível enviar a inscrição.'
        );
      }

      if (msg) {
        msg.textContent = result.message;
        msg.classList.remove('hidden');
      }

      form.reset();

    } catch (error) {
      if (msg) {
        msg.textContent = location.protocol === 'file:'
          ? 'Para enviar a inscrição, inicia o site com INICIAR-ULANDU.bat.'
          : error.message;

        msg.classList.remove('hidden');
      }
    }
  });

  // ==========================================
  // CONTADORES ANIMADOS — INDICADORES ULANDU
  // ==========================================

  function animateStats() {
    const nodes = $$('[data-stat]');

    if (!nodes.length) return;

    // Os valores são definidos no HTML através de data-target.
    // A API antiga não substitui os novos indicadores.

    nodes.forEach(element => {
      element.textContent = '0';
      delete element.dataset.counted;
    });

    const run = element => {
      if (element.dataset.counted) return;

      element.dataset.counted = '1';

      const target = Math.max(
        0,
        Number(element.dataset.target) || 0
      );

      const suffix = element.dataset.suffix || '';

      if (reduceMotion) {
        element.textContent =
          target.toLocaleString('pt-PT') + suffix;

        return;
      }

      const start = performance.now();
      const duration = 1350;

      const tick = now => {
        const progress = Math.min(
          1,
          (now - start) / duration
        );

        const current = Math.floor(
          target * (1 - Math.pow(1 - progress, 3))
        );

        element.textContent =
          current.toLocaleString('pt-PT') +
          (progress === 1 ? suffix : '');

        if (progress < 1) {
          requestAnimationFrame(tick);
        }
      };

      requestAnimationFrame(tick);
    };

    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            run(entry.target);
            io.unobserve(entry.target);
          }
        });
      }, { threshold: .45 });

      nodes.forEach(node => io.observe(node));

    } else {
      nodes.forEach(run);
    }
  }

  animateStats();

  // ==========================================
  // PESQUISA GLOBAL
  // ==========================================

  const searchForm = $('#global-search');
  const searchInput = $('#global-search-input');
  const searchResults = $('#global-search-results');

  searchForm?.addEventListener('submit', async event => {
    event.preventDefault();

    const query = (searchInput?.value || '').trim();

    if (!query || !searchResults) return;

    searchResults.classList.remove('hidden');
    searchResults.textContent = 'A pesquisar…';

    const results = [];

    const add = (title, description, url) => {
      if (
        (title + ' ' + description)
          .toLowerCase()
          .includes(query.toLowerCase())
      ) {
        results.push({ title, description, url });
      }
    };

    const staticItems = [
      [
        'Serviços',
        'Comunicação estratégica, assessoria de imprensa, eventos e formação',
        'servicos.html'
      ],
      [
        'Academia Ulandu',
        'Cursos e programas de formação profissional',
        'academia.html'
      ],
      [
        'Quem Somos',
        'História, missão e visão da Ulandu',
        'sobre.html'
      ],
      [
        'Contacto',
        'Fale com a equipa da Ulandu pelo WhatsApp',
        generalWhatsAppUrl
      ],
      [
        'Fórum CIAI',
        'Fórum, comunicação e diálogo',
        'forum-ciai.html'
      ],
      [
        'Diálogos',
        'Encontros e conversas profissionais',
        'dialogos.html'
      ]
    ];

    staticItems.forEach(item => add(...item));

    academyCourses.forEach(course => {
      add(course.title, course.description, 'academia.html');
    });

    try {
      const contentResponse = await fetch('/api/content');

      if (contentResponse.ok) {
        (await contentResponse.json()).forEach(item => {
          add(
            item.title,
            item.summary || item.body,
            ({
              news: 'noticias.html',
              blog: 'blog.html',
              project: 'projetos.html',
              media: 'multimedia.html'
            })[item.type] || 'noticias.html'
          );
        });
      }

    } catch (_) {}

    searchResults.replaceChildren();

    if (!results.length) {
      searchResults.textContent =
        'Não foram encontrados resultados. Tenta outras palavras.';

      return;
    }

    results.slice(0, 8).forEach(item => {
      const link = document.createElement('a');

      link.href = item.url;

      const strong = document.createElement('strong');

      strong.textContent = item.title;

      const small = document.createElement('div');

      small.textContent = item.description;

      link.append(strong, small);

      searchResults.append(link);
    });
  });

  

  // ==========================================
  // ANO AUTOMÁTICO NO RODAPÉ
  // ==========================================

  $$('[data-year]').forEach(element => {
    element.textContent = new Date().getFullYear();
  });

})();
