/* ==========================================================================
   [BUSINESS NAME] — Hand Shoveling in [TOWN]
   Lightweight vanilla JS: falling snow, tap-to-shovel hero, quote form.
   No dependencies.
   ========================================================================== */
(function () {
  'use strict';

  var root = document.documentElement;
  root.classList.add('js');

  var reduceMotion = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function prefersReduced() { return !!(reduceMotion && reduceMotion.matches); }

  /* Show/hide helper: keeps the `hidden` attribute and inline display in sync so
     author display rules (e.g. .form { display: grid }) can never defeat it. */
  function setHidden(el, hidden) {
    if (!el) return;
    if (hidden) {
      el.hidden = true;
      el.style.display = 'none';
    } else {
      el.hidden = false;
      el.style.display = '';
    }
  }

  /* ------------------------------------------------------------------------
     Footer year
     ------------------------------------------------------------------------ */
  var yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ------------------------------------------------------------------------
     Subtle falling snow (canvas behind content)
     ------------------------------------------------------------------------ */
  (function snowfall() {
    var canvas = document.getElementById('snowfall');
    if (!canvas || !canvas.getContext || !window.requestAnimationFrame) return;
    var ctx = null;
    try { ctx = canvas.getContext('2d'); } catch (e) { ctx = null; }
    if (!ctx) return;

    var flakes = [];
    var w = 0, h = 0, dpr = 1;
    var rafId = 0, last = 0, running = false;

    function rand(min, max) { return min + Math.random() * (max - min); }

    function makeFlake(fromTop) {
      return {
        x: rand(-20, w + 20),
        y: fromTop ? rand(-h * 0.2, -4) : rand(0, h),
        r: rand(1.1, 3.1),
        speed: rand(14, 42),          // px per second
        drift: rand(8, 26),           // sway amplitude px
        phase: rand(0, Math.PI * 2),
        freq: rand(0.4, 1.1),         // sway speed
        wind: rand(-6, 10),           // slow horizontal push
        alpha: rand(0.45, 0.92)
      };
    }

    function resize() {
      w = window.innerWidth || document.documentElement.clientWidth || 1;
      h = window.innerHeight || document.documentElement.clientHeight || 1;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      var target = Math.round((w * h) / 26000);
      target = Math.min(84, Math.max(26, target));
      if (prefersReduced()) target = Math.min(target, 18);

      while (flakes.length < target) flakes.push(makeFlake(false));
      if (flakes.length > target) flakes.length = target;
      // after a shrink, pull any out-of-view flakes back into the frame
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        if (f.x > w + 24 || f.x < -24) f.x = rand(-20, w + 20);
        if (f.y > h + 6) f.y = rand(0, h);
      }
      drawStatic();
    }

    function drawFlake(f) {
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, ' + f.alpha.toFixed(3) + ')';
      ctx.fill();
    }

    function drawStatic() {
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < flakes.length; i++) drawFlake(flakes[i]);
    }

    function tick(now) {
      if (!running) return;
      if (!last) last = now;
      var dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        f.phase += f.freq * dt;
        f.y += f.speed * dt;
        f.x += (Math.sin(f.phase) * f.drift + f.wind) * dt;
        if (f.y > h + 6) {
          f.y = rand(-24, -4);
          f.x = rand(-20, w + 20);
        }
        if (f.x < -24) f.x = w + 20;
        else if (f.x > w + 24) f.x = -20;
        drawFlake(f);
      }
      rafId = window.requestAnimationFrame(tick);
    }

    function start() {
      if (running || prefersReduced() || document.hidden) return;
      running = true;
      last = 0;
      rafId = window.requestAnimationFrame(tick);
    }

    function stop() {
      running = false;
      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = 0;
    }

    var resizeTimer = 0;
    window.addEventListener('resize', function () {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(resize, 150);
    }, { passive: true });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop();
      else start();
    });

    function onMotionChange() {
      if (prefersReduced()) stop();
      resize();     // recompute the flake count and paint a static frame
      start();      // no-op while reduced motion is on or the tab is hidden
    }
    if (reduceMotion) {
      if (reduceMotion.addEventListener) reduceMotion.addEventListener('change', onMotionChange);
      else if (reduceMotion.addListener) reduceMotion.addListener(onMotionChange);
    }

    resize();
    start();
  })();

  /* ------------------------------------------------------------------------
     Nav shadow on scroll
     ------------------------------------------------------------------------ */
  (function navScroll() {
    var nav = document.querySelector('.nav');
    if (!nav) return;
    var ticking = false;
    function update() {
      nav.classList.toggle('is-scrolled', window.scrollY > 12);
      ticking = false;
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
    }, { passive: true });
    update();
  })();

  /* ------------------------------------------------------------------------
     Hero: tap to shovel
     ------------------------------------------------------------------------ */
  (function hero() {
    var stage = document.getElementById('shovelStage');
    if (!stage) return;

    var video = document.getElementById('shovelVideo');
    var hint = document.getElementById('stageHint');
    var hintText = document.getElementById('stageHintText');
    var countEl = document.getElementById('snowballCount');
    var countText = document.getElementById('snowballCountText');
    var row = document.getElementById('snowballRow');
    var cta = document.getElementById('heroQuote');
    var ctaWrap = cta ? cta.parentElement : null;
    var hintP = document.getElementById('tapHint');
    var status = document.getElementById('tapStatus');

    var UNLOCK_AT = 3;
    var MAX_VISIBLE_BALLS = 14;
    var PLACEHOLDER_MS = 1650; // styles.css: snowball-in delay 1.05s + 0.55s = 1.6s
    var STORAGE_KEY = 'shovel-taps-v1';

    var taps = 0;
    var playing = false;        // an animation (video or placeholder) is running
    var videoUsable = false;    // the real clip loaded and hasn't errored
    var placeholderTimer = 0;
    var playToken = 0;          // invalidates stale play() rejections / ended events
    var lastRowLimit = 0;

    /* ---- Restore taps for this tab (survives accidental refresh) ---- */
    try {
      var saved = window.sessionStorage ? parseInt(window.sessionStorage.getItem(STORAGE_KEY) || '0', 10) : 0;
      if (saved > 0 && isFinite(saved)) taps = Math.min(saved, 999);
    } catch (e) { /* private mode / storage blocked: ignore */ }

    function saveTaps() {
      try { if (window.sessionStorage) window.sessionStorage.setItem(STORAGE_KEY, String(taps)); } catch (e) {}
    }

    function setHint(text) {
      if (hintText) hintText.textContent = text;
      else if (hint) hint.textContent = text;
    }

    function updateCountUI(bump) {
      if (countText) countText.textContent = taps + (taps === 1 ? ' snowball' : ' snowballs');
      if (countEl && bump) {
        countEl.classList.remove('is-bumped');
        void countEl.offsetWidth; // restart the bump animation
        countEl.classList.add('is-bumped');
      }
    }

    /* How many snowballs fit in the row right now: measured from the rendered
       ball, so it follows the CSS; the rest collapse into a "+N" chip. */
    function maxVisibleBalls() {
      if (!row) return MAX_VISIBLE_BALLS;
      var probe = document.createElement('span');
      probe.className = 'sb';
      probe.style.animation = 'none';
      probe.style.visibility = 'hidden';
      row.appendChild(probe);
      var ball = probe.offsetWidth || 30;
      row.removeChild(probe);
      var cs = window.getComputedStyle ? window.getComputedStyle(row) : null;
      var gap = cs ? parseFloat(cs.columnGap || cs.gap) : NaN;
      if (!isFinite(gap)) gap = 6;
      var pad = 0;
      if (cs) pad = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
      var rowWidth = row.clientWidth || window.innerWidth || 320;
      var avail = Math.max(0, rowWidth - pad - 56); // room for the "+N" chip
      var fit = Math.floor((avail + gap) / (ball + gap));
      return Math.max(1, Math.min(MAX_VISIBLE_BALLS, fit));
    }

    function renderRow(animateLast) {
      if (!row) return;
      var limit = maxVisibleBalls();
      lastRowLimit = limit;
      row.innerHTML = '';
      var visible = Math.min(taps, limit);
      for (var i = 0; i < visible; i++) {
        var b = document.createElement('span');
        b.className = 'sb';
        if (animateLast) {
          // keep the older snowballs still; only the newest one pops in
          if (i < visible - 1) b.style.animation = 'none';
        } else if (!prefersReduced()) {
          b.style.animationDelay = Math.min(i * 35, 500) + 'ms';
        }
        row.appendChild(b);
      }
      if (taps > limit) {
        var more = document.createElement('span');
        more.className = 'sb sb--more';
        more.textContent = '+' + (taps - limit);
        row.appendChild(more);
      }
    }

    function announceTap(justUnlocked) {
      if (!status) return;
      var msg;
      if (taps >= UNLOCK_AT) {
        msg = justUnlocked
          ? 'Three snowballs! Your free quote button is ready.'
          : 'Snowball ' + taps + ' added.';
      } else {
        msg = 'Snowball ' + taps + ' added. ' + (UNLOCK_AT - taps) + ' more to unlock your free quote.';
      }
      status.textContent = msg;
    }

    function unlockQuote() {
      if (!ctaWrap) return;
      ctaWrap.classList.add('is-ready');
      if (hintP) hintP.textContent = 'Your free quote button is ready.';
    }

    function ripple(x, y) {
      if (prefersReduced()) return;
      var r = document.createElement('span');
      r.className = 'stage__ripple';
      r.style.left = x + 'px';
      r.style.top = y + 'px';
      stage.appendChild(r);
      window.setTimeout(function () { if (r.parentNode) r.parentNode.removeChild(r); }, 650);
    }

    function freeze() {
      playing = false;
      stage.classList.remove('is-playing');
      stage.classList.add('is-frozen');
      setHint('Tap to shovel again');
    }

    /* Built-in placeholder clip (CSS animation): plays once, then freezes on the snowball. */
    function playPlaceholder() {
      window.clearTimeout(placeholderTimer);
      placeholderTimer = 0;
      stage.classList.remove('is-playing', 'is-frozen');
      void stage.offsetWidth; // restart the CSS animations from the top
      if (prefersReduced()) { freeze(); return; }
      playing = true;
      stage.classList.add('is-playing');
      setHint('Shoveling…');
      placeholderTimer = window.setTimeout(function () {
        placeholderTimer = 0;
        if (playing) freeze();
      }, PLACEHOLDER_MS);
    }

    function fallbackToPlaceholder() {
      videoUsable = false;
      stage.classList.remove('has-video');
      playPlaceholder();
    }

    function playClip() {
      window.clearTimeout(placeholderTimer);
      placeholderTimer = 0;
      playToken++;
      var token = playToken;

      if (videoUsable && video) {
        stage.classList.add('has-video');
        stage.classList.remove('is-frozen');
        stage.classList.add('is-playing');
        playing = true;
        setHint('Shoveling…');

        // Reduced motion: skip playback and show the last frame (the snowball) right away.
        if (prefersReduced() && isFinite(video.duration) && video.duration > 0) {
          playing = false;
          stage.classList.remove('is-playing');
          stage.classList.add('is-frozen');
          try {
            video.pause();
            video.currentTime = Math.max(0, video.duration - 0.05);
          } catch (e) {}
          setHint('Tap to shovel again');
          return;
        }

        try {
          video.pause();
          video.currentTime = 0;
        } catch (e) {}

        var p = null;
        var threw = false;
        try { p = video.play(); } catch (e) { threw = true; }
        if (threw) {
          if (token === playToken) fallbackToPlaceholder();
          return;
        }
        if (p && typeof p.then === 'function') {
          p.then(function () {
            // Playback started; the 'ended' event finishes the clip.
          }, function () {
            // A newer tap pauses/resets the video, which rejects the previous play()
            // with AbortError — only treat a rejection from the latest tap as a failure.
            if (token !== playToken) return;
            fallbackToPlaceholder();
          });
        }
        return;
      }

      playPlaceholder();
    }

    /* ---- Initial paint from restored state (done before video setup so a
       restored frozen stage keeps the placeholder's snowball, not a first frame) ---- */
    updateCountUI(false);
    renderRow(false);
    if (taps >= UNLOCK_AT) unlockQuote();
    if (taps > 0) {
      stage.classList.add('is-frozen');
      setHint('Tap to shovel again');
    }

    /* ---- Video detection: use the real clip only if it actually loads ---- */
    function onVideoReady() {
      if (!video || video.error) return;
      videoUsable = true;
      // Only reveal the video when nothing is mid-animation or frozen on the placeholder.
      if (!playing && !stage.classList.contains('is-frozen')) {
        stage.classList.add('has-video');
      }
    }

    function handleVideoError() {
      var wasVideoPlaying = playing && stage.classList.contains('has-video');
      videoUsable = false;
      stage.classList.remove('has-video');
      if (wasVideoPlaying) {
        // The clip broke mid-play: finish with the built-in placeholder clip instead.
        playToken++;
        playPlaceholder();
      }
    }

    if (video) {
      video.addEventListener('loadeddata', onVideoReady);
      video.addEventListener('canplay', onVideoReady);
      video.addEventListener('error', handleVideoError);

      var sources = video.querySelectorAll('source');
      if (sources.length) {
        // <source> errors don't bubble; the last one failing means every source failed.
        sources[sources.length - 1].addEventListener('error', function () {
          if (video.readyState < 2) handleVideoError();
        });
      }

      video.addEventListener('ended', function () {
        if (!videoUsable || !playing) return; // ignore stale or placeholder-time events
        // Freeze on the last frame: leave the video exactly where it stopped.
        freeze();
      });

      if (video.error || video.networkState === 3) {
        // Failed before this script ran (e.g. cached 404).
        videoUsable = false;
        stage.classList.remove('has-video');
      } else if (video.readyState >= 2 && video.videoWidth > 0) {
        videoUsable = true;
        if (!stage.classList.contains('is-frozen')) stage.classList.add('has-video');
      }
    }

    function onTap(evt) {
      // Ripple at the tap point (keyboard activation has no pointer position -> centre).
      var rect = stage.getBoundingClientRect();
      var x = rect.width / 2, y = rect.height / 2;
      if (evt && typeof evt.clientX === 'number' && (evt.clientX !== 0 || evt.clientY !== 0)) {
        x = evt.clientX - rect.left;
        y = evt.clientY - rect.top;
      }
      ripple(x, y);

      taps = Math.min(taps + 1, 999);
      saveTaps();
      updateCountUI(true);
      renderRow(true);
      playClip();

      var justUnlocked = false;
      if (taps >= UNLOCK_AT && ctaWrap && !ctaWrap.classList.contains('is-ready')) {
        unlockQuote();
        justUnlocked = true;
      }
      announceTap(justUnlocked);
    }

    // The stage is a <button>: one click event per tap covers mouse, touch and
    // keyboard (Enter/Space) with no separate touchstart handler to double-count.
    stage.addEventListener('click', onTap);

    // Keep the snowball row fitting the viewport when it is resized / rotated.
    var rowResizeTimer = 0;
    window.addEventListener('resize', function () {
      if (!row) return;
      window.clearTimeout(rowResizeTimer);
      rowResizeTimer = window.setTimeout(function () {
        if (maxVisibleBalls() !== lastRowLimit) renderRow(true);
      }, 150);
    }, { passive: true });
  })();

  /* ------------------------------------------------------------------------
     Pricing "preset" links → pre-check the matching boxes and go to the form
     ------------------------------------------------------------------------ */
  (function presets() {
    var map = {
      walkway: ['Walkway'],
      driveway: ['Driveway'],
      all: ['Driveway', 'Walkway', 'Front steps']
    };
    var buttons = document.querySelectorAll('[data-preset]');
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].addEventListener('click', function () {
        var want = map[this.getAttribute('data-preset')] || [];
        var form = document.getElementById('quoteForm');
        var boxes = document.querySelectorAll('#quoteForm input[name="needs"]');
        for (var j = 0; j < boxes.length; j++) {
          boxes[j].checked = want.indexOf(boxes[j].value) !== -1;
        }
        var needsErr = document.getElementById('q-needs-err');
        var needsFieldset = document.getElementById('q-needs');
        if (needsFieldset) needsFieldset.classList.remove('has-error');
        setHidden(needsErr, true);

        // If the success panel is showing, bring the form back for the new request.
        var success = document.getElementById('quoteSuccess');
        if (success && form && !success.hidden) {
          setHidden(success, true);
          setHidden(form, false);
        }
        // A validation banner from an earlier attempt may no longer apply.
        var statusEl = document.getElementById('formStatus');
        if (statusEl && !statusEl.hidden && form && !form.querySelector('[aria-invalid="true"]')) {
          setHidden(statusEl, true);
          statusEl.textContent = '';
        }
      });
    }
  })();

  /* ------------------------------------------------------------------------
     Quote request form
     ------------------------------------------------------------------------ */
  (function quoteForm() {
    var form = document.getElementById('quoteForm');
    if (!form) return;

    var success = document.getElementById('quoteSuccess');
    var successTitle = document.getElementById('successTitle');
    var successText = document.getElementById('successText');
    var emailBtn = document.getElementById('sendEmail');
    var smsBtn = document.getElementById('textInstead');
    var copyBtn = document.getElementById('copyDetails');
    var editBtn = document.getElementById('editRequest');
    var statusEl = document.getElementById('formStatus');
    var needsFieldset = document.getElementById('q-needs');
    var needsErr = document.getElementById('q-needs-err');
    var submitBtn = form.querySelector('button[type="submit"]');
    var submitHTML = submitBtn ? submitBtn.innerHTML : '';

    var nameInput = document.getElementById('q-name');
    var phoneInput = document.getElementById('q-phone');
    var addressInput = document.getElementById('q-address');
    var notesInput = document.getElementById('q-notes');

    // Contact details are read from the page's own links, so there is one place
    // to edit them (index.html) and the mailto/sms/error text stay in sync.
    var emailLink = document.querySelector('a[href^="mailto:"]');
    var telLink = document.querySelector('a[href^="tel:"]');
    var smsLink = document.querySelector('a[href^="sms:"]');
    var EMAIL = (emailLink && emailLink.getAttribute('href').replace(/^mailto:/i, '').split('?')[0]) || 'hello@example.com';
    var SMS_HREF = (smsLink && smsLink.getAttribute('href').split('?')[0]) || 'sms:+15555550123';
    var PHONE_DISPLAY = (telLink && telLink.textContent.replace(/\s+/g, ' ').trim()) || '(555) 555-0123';

    var statusIsValidation = false;
    var submitting = false;
    var copyResetTimer = 0;

    function field(id) { return document.getElementById(id); }
    function errFor(id) { return document.getElementById(id + '-err'); }

    // Make sure the success panel starts hidden even if author display rules
    // would otherwise override the [hidden] attribute.
    setHidden(success, true);
    setHidden(form, false);
    setHidden(statusEl, true);
    setHidden(needsErr, true);

    function setStatus(message, isValidation) {
      statusIsValidation = !!isValidation;
      if (!statusEl) return;
      statusEl.textContent = message || '';
      setHidden(statusEl, !message);
    }

    // Hide the generic "Almost there" banner once every flagged field is fixed.
    function clearValidationStatus() {
      if (!statusEl || !statusIsValidation || statusEl.hidden) return;
      if (form.querySelector('[aria-invalid="true"]')) return;
      if (needsFieldset && needsFieldset.classList.contains('has-error')) return;
      setStatus('', false);
    }

    function setError(input, msg) {
      if (!input) return;
      var err = errFor(input.id);
      if (msg) {
        input.setAttribute('aria-invalid', 'true');
        if (err) { err.textContent = msg; setHidden(err, false); }
      } else {
        input.removeAttribute('aria-invalid');
        // Empty the text too: a hidden node referenced by aria-describedby is
        // still exposed as the accessible description.
        if (err) { err.textContent = ''; setHidden(err, true); }
      }
    }

    function clearNeedsError() {
      if (!needsFieldset) return;
      needsFieldset.classList.remove('has-error');
      if (needsErr) { needsErr.textContent = ''; setHidden(needsErr, true); }
    }

    function showNeedsError() {
      if (!needsFieldset) return;
      needsFieldset.classList.add('has-error');
      if (needsErr) {
        needsErr.textContent = 'Pick at least one — not sure? Choose "Not sure yet".';
        setHidden(needsErr, false);
      }
    }

    function digits(v) { return (v || '').replace(/\D+/g, ''); }

    function validatePhone(v) {
      var d = digits(v);
      if (d.length === 10) return true;
      if (d.length === 11 && d.charAt(0) === '1') return true; // +1 / 1-xxx-xxx-xxxx
      return false;
    }

    function validate() {
      var firstInvalid = null;

      if (nameInput) {
        if (!nameInput.value.trim()) {
          setError(nameInput, 'Please tell me your name.');
          firstInvalid = firstInvalid || nameInput;
        } else setError(nameInput, '');
      }

      if (phoneInput) {
        if (!phoneInput.value.trim()) {
          setError(phoneInput, 'Please add a phone number so I can reach you.');
          firstInvalid = firstInvalid || phoneInput;
        } else if (!validatePhone(phoneInput.value)) {
          setError(phoneInput, 'Please add a 10-digit phone number so I can reach you.');
          firstInvalid = firstInvalid || phoneInput;
        } else setError(phoneInput, '');
      }

      if (addressInput) {
        if (!addressInput.value.trim()) {
          setError(addressInput, 'Please add your street address so I know where to shovel.');
          firstInvalid = firstInvalid || addressInput;
        } else setError(addressInput, '');
      }

      var checked = form.querySelectorAll('input[name="needs"]:checked');
      if (!checked.length) {
        showNeedsError();
        firstInvalid = firstInvalid || (needsFieldset && needsFieldset.querySelector('input'));
      } else clearNeedsError();

      return firstInvalid;
    }

    function collect() {
      var needs = [];
      var boxes = form.querySelectorAll('input[name="needs"]:checked');
      for (var i = 0; i < boxes.length; i++) needs.push(boxes[i].value);
      return {
        name: nameInput ? nameInput.value.trim() : '',
        phone: phoneInput ? phoneInput.value.trim() : '',
        address: addressInput ? addressInput.value.trim() : '',
        needs: needs,
        notes: notesInput ? notesInput.value.trim() : ''
      };
    }

    function buildSummary(d) {
      var lines = [
        'Snow shoveling quote request',
        '',
        'Name: ' + d.name,
        'Phone: ' + d.phone,
        'Address: ' + d.address,
        'Needs shoveling: ' + d.needs.join(', ')
      ];
      if (d.notes) lines.push('Notes: ' + d.notes);
      return lines.join('\n');
    }

    function addParam(href, key, value) {
      return href + (href.indexOf('?') === -1 ? '?' : '&') + key + '=' + encodeURIComponent(value);
    }

    function showSuccess(d) {
      var summary = buildSummary(d);
      var subject = 'Quote request — ' + d.name + ' in [TOWN]';
      var firstName = d.name.split(/\s+/)[0] || d.name;

      if (successText) {
        successText.innerHTML = '';
        var p1 = document.createElement('p');
        var strong = document.createElement('strong');
        strong.textContent = 'Thanks, ' + firstName + '! ';
        p1.appendChild(strong);
        p1.appendChild(document.createTextNode(
          'I\'ve got your request for ' + d.address + ' (' + d.needs.join(', ').toLowerCase() + '). ' +
          'Tap "Send by email" to get it to me, and I\'ll reply within a day with a flat price.'
        ));
        successText.appendChild(p1);
      }
      if (successTitle) successTitle.textContent = 'Thanks, ' + firstName + '!';
      if (emailBtn) {
        emailBtn.href = 'mailto:' + EMAIL + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(summary);
      }
      if (smsBtn) smsBtn.href = addParam(SMS_HREF, 'body', summary);
      if (copyBtn) {
        copyBtn.dataset.summary = summary;
        window.clearTimeout(copyResetTimer);
        copyBtn.textContent = 'Copy details';
      }

      setHidden(form, true);
      setHidden(success, false);
      setStatus('', false);

      if (successTitle && successTitle.focus) {
        try { successTitle.focus({ preventScroll: true }); }
        catch (e) { try { successTitle.focus(); } catch (e2) {} }
      }
      if (success && success.scrollIntoView) {
        try { success.scrollIntoView({ behavior: prefersReduced() ? 'auto' : 'smooth', block: 'center' }); } catch (e) {}
      }
    }

    function setSubmitting(on) {
      submitting = on;
      if (!submitBtn) return;
      submitBtn.disabled = on;
      if (on) submitBtn.textContent = 'Sending…';
      else submitBtn.innerHTML = submitHTML;
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (submitting) return;
      setStatus('', false);

      // Honeypot: silently accept bots without doing anything.
      var honey = form.querySelector('input[name="company"]');
      if (honey && honey.value) return;

      var invalid = validate();
      if (invalid) {
        try { invalid.focus(); } catch (e) {}
        setStatus('Almost there — please fix the highlighted fields above.', true);
        return;
      }

      var data = collect();
      var endpoint = (form.getAttribute('data-endpoint') || '').trim();

      // Optional real backend: set data-endpoint="https://formspree.io/f/xxxx" (or your own URL).
      if (endpoint && typeof window.fetch === 'function') {
        setSubmitting(true);
        var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
        var abortTimer = controller ? window.setTimeout(function () { controller.abort(); }, 15000) : 0;
        var finish = function () {
          if (abortTimer) window.clearTimeout(abortTimer);
          abortTimer = 0;
          setSubmitting(false);
        };

        fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify(data),
          signal: controller ? controller.signal : undefined
        }).then(function (res) {
          return !!res.ok;
        }, function () {
          return false;
        }).then(function (ok) {
          finish();
          if (ok) {
            showSuccess(data);
          } else {
            setStatus('Hmm, that didn\'t go through. Please call or text ' + PHONE_DISPLAY + ' instead — sorry about that!', false);
          }
        });
        return;
      }

      // No backend configured: show the confirmation with email / copy / text options.
      showSuccess(data);
    });

    // Live-clear errors as the user fixes them, and retire the banner once all are fixed.
    function liveClear(input, isValid) {
      if (!input) return;
      var handler = function () {
        if (input.getAttribute('aria-invalid') !== 'true') return;
        if (!isValid(input.value)) return;
        setError(input, '');
        clearValidationStatus();
      };
      input.addEventListener('input', handler);
      input.addEventListener('blur', handler);
    }
    liveClear(nameInput, function (v) { return v.trim().length > 0; });
    liveClear(phoneInput, validatePhone);
    liveClear(addressInput, function (v) { return v.trim().length > 0; });

    var boxes = form.querySelectorAll('input[name="needs"]');
    for (var i = 0; i < boxes.length; i++) {
      boxes[i].addEventListener('change', function () {
        if (form.querySelector('input[name="needs"]:checked')) {
          clearNeedsError();
          clearValidationStatus();
        }
      });
    }

    if (editBtn && success) {
      editBtn.addEventListener('click', function () {
        setHidden(success, true);
        setHidden(form, false);
        setStatus('', false);
        var first = nameInput || form.querySelector('input:not([type="hidden"])');
        if (first && first.focus) {
          try { first.focus({ preventScroll: true }); } catch (e) { try { first.focus(); } catch (e2) {} }
        }
        if (form.scrollIntoView) {
          try { form.scrollIntoView({ behavior: prefersReduced() ? 'auto' : 'smooth', block: 'center' }); } catch (e) {}
        }
      });
    }

    function fallbackCopy(text) {
      var active = document.activeElement;
      var ta = null;
      try {
        ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.setAttribute('aria-hidden', 'true');
        ta.style.position = 'fixed';
        ta.style.top = '0';
        ta.style.left = '0';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        ta.setSelectionRange(0, ta.value.length);
        var ok = document.execCommand('copy');
        document.body.removeChild(ta);
        if (active && active.focus) {
          try { active.focus({ preventScroll: true }); } catch (e) { try { active.focus(); } catch (e2) {} }
        }
        return ok;
      } catch (e) {
        if (ta && ta.parentNode) ta.parentNode.removeChild(ta);
        return false;
      }
    }

    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        var text = copyBtn.dataset.summary || '';
        if (!text) return;
        var finish = function (ok) {
          window.clearTimeout(copyResetTimer);
          copyBtn.textContent = ok ? 'Copied!' : 'Select & copy below';
          if (!ok) window.prompt('Copy your request details:', text);
          copyResetTimer = window.setTimeout(function () {
            copyBtn.textContent = 'Copy details';
          }, 2200);
        };
        var fallback = function () { finish(fallbackCopy(text)); };
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(function () { finish(true); }, fallback);
            return;
          }
        } catch (e) {}
        fallback();
      });
    }
  })();

  /* ------------------------------------------------------------------------
     In-page navigation: move focus to the destination for keyboard/screen-reader users
     ------------------------------------------------------------------------ */
  (function focusTargets() {
    var links = document.querySelectorAll('a[href^="#"]');

    // Only take focus when the click is still the active interaction: the
    // clicked link (or nothing) must still be focused, and the hash must have
    // landed on the target. If the user has already moved on (typing in the
    // form, validation focus, another link), the delayed heading focus bails
    // instead of stealing focus.
    function stillOnLink(link) {
      var active = document.activeElement;
      if (!active) return true;
      var tag = active.tagName;
      return active === link || active === document.body || active === document.documentElement ||
        tag === 'BODY' || tag === 'HTML';
    }

    for (var i = 0; i < links.length; i++) {
      links[i].addEventListener('click', function () {
        var link = this;
        var id = link.getAttribute('href').slice(1);
        if (!id) return;
        var target = document.getElementById(id);
        if (!target) return;
        window.setTimeout(function () {
          var hash = window.location ? window.location.hash : '';
          if (hash && hash !== '#' + id) return; // navigated elsewhere meanwhile
          if (!stillOnLink(link)) return;        // focus moved on meanwhile
          var heading = target.querySelector('h1, h2, h3') || target;
          if (heading === target && target.id === 'top') {
            // "Back to top": focus the page heading rather than the fixed nav bar.
            heading = document.querySelector('main h1') || target;
          }
          if (heading.hasAttribute && !heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1');
          try { heading.focus({ preventScroll: true }); }
          catch (e) { try { heading.focus(); } catch (e2) {} }
        }, prefersReduced() ? 0 : 450);
      });
    }
  })();

  /* ------------------------------------------------------------------------
     Scroll reveal (sections fade up as they enter the viewport)
     ------------------------------------------------------------------------ */
  (function reveal() {
    if (prefersReduced() || !('IntersectionObserver' in window)) return;
    var els = document.querySelectorAll('.section__head, .step, .service, .plan, .area__copy, .area__map, .quote__intro, .quote__card, .services__note, .pricing__note');
    if (!els.length) return;
    var i;

    for (i = 0; i < els.length; i++) els[i].classList.add('reveal');

    // Stagger reveal siblings a little (counted without :scope for wider support).
    for (i = 0; i < els.length; i++) {
      var parent = els[i].parentElement;
      if (!parent) continue;
      var index = 0;
      for (var c = 0; c < parent.children.length; c++) {
        var child = parent.children[c];
        if (child === els[i]) {
          if (index > 0) els[i].style.transitionDelay = Math.min(index * 70, 280) + 'ms';
          break;
        }
        if (child.classList && child.classList.contains('reveal')) index++;
      }
    }

    var io;
    try {
      io = new IntersectionObserver(function (entries) {
        for (var k = 0; k < entries.length; k++) {
          if (entries[k].isIntersecting) {
            entries[k].target.classList.add('is-visible');
            io.unobserve(entries[k].target);
          }
        }
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    } catch (e) {
      // Never leave content invisible if the observer can't be created.
      for (i = 0; i < els.length; i++) {
        els[i].classList.remove('reveal');
        els[i].style.transitionDelay = '';
      }
      return;
    }
    for (i = 0; i < els.length; i++) io.observe(els[i]);
  })();
})();
