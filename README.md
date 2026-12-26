# Sito CV

Sito statico pubblicato sotto `/cv/`. Gli asset serviti sono `index.html`, `styles.css`, `print.css`, `fonts/fonts.css`, `navigation.js`, `favicon.svg`, due font WOFF2 e le rispettive licenze in `fonts/`. Si possono usare direttamente senza una build. La pagina carica Manrope e DM Sans dallo stesso hosting, senza richieste a Google Fonts. Provenienza, pesi e hash sono in [fonts/README.md](fonts/README.md).

## Stampa del CV

**Stampa CV**, ⌘P e Ctrl+P usano [print.css](print.css) per impaginare i contenuti del sito su due fogli A4. Per riprodurre il layout scegliere A4 verticale, scala 100% e margini predefiniti, disattivando intestazioni e piè di pagina del browser. La numerazione richiede il supporto dei riquadri di margine CSS.

Il primo foglio contiene contatti, profilo ed esperienze. Il secondo raccoglie approccio manageriale, competenze, lingue, formazione, interventi e autorizzazione al trattamento dei dati. “Risultati in evidenza” rimane solo a schermo. Ogni stampa usa il contenuto HTML corrente, senza un PDF da aggiornare a parte.

## Policy del browser

`index.html` dichiara una Content Security Policy in meta, subito dopo il charset e prima delle risorse. Script, CSS, immagini e font sono limitati alla stessa origine; script e stili inline non sono autorizzati. Sono vietati oggetti incorporati, modifiche alla base degli URL e invii di form. Il runtime può continuare a impostare le variabili CSS tramite CSSOM. Nuove risorse esterne devono essere valutate insieme alla policy; evitare wildcard o `unsafe-inline` per aggirare un errore.

Il meta `no-referrer` omette il Referer delle navigazioni e delle richieste governate dal documento. I font in un CSS esterno seguono invece la policy della risposta CSS e rimangono locali. Queste regole viaggiano con l'HTML anche nel pacchetto Pages. Il server di sviluppo non aggiunge header che farebbero apparire più protetta l'anteprima rispetto al deployment.

GitHub Pages non offre header HTTP personalizzati nella configurazione attuale. Il meta CSP non può applicare `frame-ancestors`; `X-Content-Type-Options: nosniff` richiede a sua volta un header. Queste due protezioni restano un limite documentato dell'hosting: aggiungere un meta o un file `_headers` non lo risolve. Se in futuro si dispone di header configurabili, applicare le protezioni all'origine e verificarle sulla risposta pubblica. Riferimenti: [CSP in HTML](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy), [frame-ancestors](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/frame-ancestors), [Referrer-Policy e CSS](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Referrer-Policy), [header su Pages](https://github.com/orgs/community/discussions/54257).

## Sviluppo e verifiche

Usare Node **24.21.0**, indicato in `.node-version`. Playwright **1.62.1** è una dipendenza di sviluppo fissata nel manifest e nel lockfile; la versione determina anche le revisioni dei browser installati.

```sh
npm ci --ignore-scripts
npx playwright install chromium webkit
npm run dev
```

Il server ascolta solo su `127.0.0.1:4173`, reindirizza a `/cv/` e seleziona gli asset consentiti. `analisi/`, test, dipendenze e metadati Git non sono serviti. Su Linux, l'installazione dei browser può richiedere `npx playwright install --with-deps chromium webkit`.

```sh
npm run check
npm run test:static
npm test
npm run test:regressions
```

`check` valida HTML, riferimenti ID/ARIA/frammenti e risorse HTML pubblicabili, presenza dei dieci asset, CSS, JavaScript e formato. `test` avvia e arresta autonomamente il server; la porta deve essere libera. Copre Chromium e WebKit sia con font locali sia con richieste font bloccate per verificare il fallback: geometria in otto viewport, testo al 200%, spaziatura personalizzata, sette frammenti, sezione corrente, header adattivo, cronologia, stampa, link senza JavaScript/API observer e riferimenti HTML. Le richieste fuori dall'origine locale sono bloccate, salvo le risposte innocue controllate dai test SEC-01 su una seconda origine di loopback. I test dei font verificano anche caricamento effettivo, licenze, assenza di tentativi di richieste esterne e aggiornamento dell'header dopo un caricamento ritardato. Le assertion usano il browser e il vero `IntersectionObserver`.

La validazione usa HTML-validate **11.16.2** (preset recommended + prettier), Stylelint **17.16.0** (regole mirate a errori CSS), ESLint **10.12.0** (recommended, sintassi browser ES2020) e Prettier **3.9.9**. Configurazioni e lockfile sono versionati. parse5 **8.0.1** legge i riferimenti HTML senza affidarsi al DOM corretto dal browser. `npm run format` applica il formato; `npm run format:check` lo verifica. Analisi, output generati, dipendenze e licenze originali dei font sono esclusi dalla formattazione. Il parametro vuoto delle fixture Playwright è l'unica eccezione al lint JavaScript ed è documentato nella configurazione.

`test:static` esegue lo stesso validatore su una copia temporanea: la pagina integra deve passare, mentre dieci alterazioni devono fallire con exit code 1 e diagnosi specifica. Copre frammento assente, ID duplicato, riferimento ARIA rotto, asset rinominato, nesting HTML, proprietà CSS sconosciuta, globale JavaScript inesistente, formato errato e i due contratti di etichettatura accessibile. Nessun asset del checkout viene modificato; le diagnosi sono conservate in `test-results/static/`. Questo controllo viene eseguito anche nel gate CI.

Al 4 ottobre 2026 `npm audit` segnala cinque voci high della stessa catena transitiva Stylelint → micromatch → braces **3.0.3**, senza patch disponibile per [GHSA-vfj7-8cjw-p6xm](https://github.com/advisories/GHSA-vfj7-8cjw-p6xm). Riguarda l'esaurimento dello stack con pattern annidati ostili. Il controllo CSS invoca l'API su ciascun foglio di stile, con configurazione locale fissa e senza pattern forniti dagli utenti; gli strumenti non sono serviti o inclusi nel pacchetto pubblico. Non si applica il downgrade automatico a Stylelint 7 suggerito da npm: perderebbe supporto e regole attuali. Rivalutare la catena quando è disponibile una correzione; la segnalazione non è dichiarata risolta.

La fixture registra le violazioni CSP e fa fallire i normali test se ne rileva. `tests/security.spec.cjs` verifica il blocco nativo degli script esterni e inline, la posizione della CSP prima delle risorse e l'assenza del Referer nei collegamenti in uscita. Le risposte di prova sono controllate e i test ripetono gli stessi stimoli senza il rispettivo meta per confermare che l'effetto dipenda dalla policy. Le sole violazioni ammesse sono quelle attese nel test del blocco CSP.

Il harness applica il movimento ridotto tramite `use.contextOptions.reducedMotion`: la versione fissata di Playwright non inoltra `use.reducedMotion` al contesto della fixture. Il controllo HAR-02 verifica nel browser sia `matchMedia` sia lo `scroll-behavior: auto` effettivo, così un'opzione ignorata non può rendere intermittenti i test di resize durante lo scorrimento animato. Riferimento: [difetto del runner Playwright](https://github.com/microsoft/playwright/issues/42001).

`test:regressions` esporta in una cartella temporanea i quattro asset della revisione `4e4f03962aa7abe2aff7644e80a3a3ff3b06c579` e controlla dieci casi noti, inclusi font esterni, assenza della CSP, dipendenza da `Array.at`, template incompleto e lavoro ripetuto nella navigazione. Ogni test selezionato deve fallire per il motivo atteso, con exit code 1; il comando complessivo passa soltanto se tutti i difetti vengono rilevati. La cronologia Git deve contenere quella revisione. I sorgenti di lavoro non vengono modificati.

```sh
npm run test:fonts
npm run test:report
```

`test:fonts` esegue soltanto i test dedicati ai font locali, già inclusi in `npm test` e nel gate CI. Dopo l'installazione iniziale di strumenti e browser, nessuna suite richiede accesso a Google. Il CSS conserva `font-display: swap` e Arial/sans-serif come fallback; i progetti `chromium-fallback` e `webkit-fallback` ne verificano la resa bloccando i download WOFF2.

Un fallimento produce screenshot, trace e dettagli in `test-results/` e un report HTML in `playwright-report/`; `test:report` apre quest'ultimo. Queste cartelle e `node_modules/` sono gitignored. I test falliti restituiscono un codice non zero e non vengono ritentati automaticamente. Le verifiche automatiche non sostituiscono Safari/iOS reali, screen reader, zoom del browser o controlli di paginazione sulla stampante di destinazione.

## CI e pubblicazione

`.github/workflows/site.yml` esegue `npm ci --ignore-scripts`, installazione esplicita dei browser e controlli su pull request, push a `main` ed esecuzione manuale. Usa Ubuntu 24.04, la versione Node del file e azioni ufficiali fissate a SHA. Le evidenze dei fallimenti vengono conservate per sette giorni e associate al commit.

Su un push a `main`, il job `Package site` dipende da `Quality checks`, e `Deploy Pages` dipende dal pacchetto. Pull request ed esecuzioni manuali eseguono soltanto i controlli. Il pacchetto `_site/` contiene esclusivamente i dieci file elencati in `scripts/site-files.cjs`, inclusi i due font e le due licenze; `npm run package:site` consente di prepararlo anche localmente. Nessun download di font viene eseguito durante la build. Nessuna cartella di analisi o del harness viene inclusa.

Il 4 ottobre 2026 sono state applicate le impostazioni remote seguenti:

- **Settings → Pages → Source: GitHub Actions** (`build_type: workflow`).
- `main` richiede una pull request e il successo di **Quality checks**, proveniente dall'app GitHub Actions; il branch deve essere aggiornato rispetto a `main`.
- Le regole valgono anche per gli amministratori; force push e cancellazione di `main` sono vietati. Non è richiesta l'approvazione di un secondo manutentore.
- Le pull request sono abilitate per i collaboratori. Il metodo di integrazione già configurato nel repository è **rebase**.

Queste impostazioni sono esterne al checkout: in un nuovo repository vanno applicate e verificate prima del primo rilascio. La sola presenza del YAML non attiva il gate. Una run fallita deve impedire il merge e saltare `Package site` e `Deploy Pages`; la source legacy da branch consentirebbe invece una pubblicazione indipendente. Riferimenti: [workflow personalizzati Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages), [protezione dei branch](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches), [Playwright in CI](https://playwright.dev/docs/ci-intro).

## Rilascio e tracciabilità

Partire da un checkout pulito e aggiornato di `origin/main`, con Node e browser indicati sopra. Creare un branch `codex/<nome-intervento>`, applicare la modifica e aggiornare il changelog. Eseguire `npm run check`, `npm run test:static` e `npm test`; per modifiche al harness eseguire anche `npm run test:regressions` con la cronologia originale disponibile.

Preparare e controllare il pacchetto con `npm run package:site`: i dieci file di `scripts/site-files.cjs` devono coincidere con i sorgenti. `_site/` è ricreata dal comando e non va modificata a mano né aggiunta a Git. Il pacchetto seleziona esplicitamente gli asset: README, analisi, test, manifest e dipendenze restano fuori dalla pubblicazione. I font e le licenze sono già nel checkout; non si scaricano font durante il packaging.

Committare, inviare il branch con `git push -u origin HEAD` e aprire una pull request verso `main` (`gh pr create`). Attendere il successo di `Quality checks` sul commit corrente (`gh pr checks --watch`); se `main` è avanzata, aggiornare il branch e attendere la nuova verifica. Integrare tramite rebase (`gh pr merge --rebase`). Il normale rilascio non richiede modifiche alla protezione né bypass amministrativi.

Dopo il merge controllare la run **Site quality and Pages** sul nuovo SHA di `main`: devono riuscire, in ordine, `Quality checks`, `Package site` e `Deploy Pages`. Conservare nei riferimenti del rilascio SHA, URL della pull request e URL della run. Una CI positiva sulla pull request non dimostra da sola che il deploy di `main` sia riuscito.

Verificare infine [il sito pubblico](https://yudeglispettri.github.io/cv/), i frammenti, i font e il caricamento senza errori. Per riscontrare la revisione servita, confrontare i dieci asset pubblici con quelli di quel commit (byte/hash); l'HTML contiene un canonical stabile, non un numero di versione. Un fallimento mantiene il deployment precedente: correggere il branch e ripetere il percorso. I report di errore CI scadono dopo sette giorni, quindi scaricare subito le evidenze necessarie tramite la pagina della run o `gh run download <run-id>`.

## Rollback

Individuare l'ultimo rilascio funzionante nelle run con **Deploy Pages** riuscito e annotarne SHA e URL. Da `origin/main` creare un nuovo branch `codex/rollback-<nome>` e usare `git revert <commit-difettoso>`; se il problema coinvolge più commit, ripristinarli dal più recente al più vecchio, verificando il diff finale. La cronologia lineare del rebase consente il revert dei singoli commit senza un merge parent.

Eseguire gli stessi controlli e preparare il pacchetto; verificare che gli asset corrispondano alla revisione funzionante scelta oppure documentare le modifiche successive conservate intenzionalmente. Aprire una pull request e attendere il controllo obbligatorio, poi integrare e verificare la nuova run di deploy e gli asset pubblici. Il rollback è un nuovo rilascio verificato: conserva la cronologia e usa lo stesso gate. Se il difetto riguarda il workflow, correggere anche quel file nella pull request; il percorso di packaging e deploy deve restare dipendente dal controllo qualità.

## Perimetro di supporto

Il sito è una pagina italiana con direzione LTR. La baseline automatizzata comprende Chromium e WebKit forniti da Playwright **1.62.1**, su macOS e Ubuntu **24.04**, con font locali e fallback. Sono coperti viewport da **320 a 1440px**, portrait e landscape, testo al **200%**, spaziatura personalizzata, collegamenti nativi senza JavaScript o senza una delle API observer, movimento ridotto e regole print.

Lo scrollspy è un miglioramento progressivo per i motori moderni con `IntersectionObserver`, `ResizeObserver`, `requestAnimationFrame`, CSS Grid e sintassi JavaScript ES2020, incluso optional chaining. Non richiede `Array.prototype.at`. Senza `IntersectionObserver` viene conservato l'offset misurato ma manca l'indicazione corrente. Senza `ResizeObserver` restano gli aggiornamenti su resize, font e pageshow. Queste simulazioni non certificano parser o browser storici.

La barra misura almeno 80 px su desktop e 64 px su telefono, oltre all'eventuale area di sicurezza del dispositivo. Quando lo spazio nella barra è limitato o lo schermo è piccolo e basso, il pulsante “Menu delle sezioni” apre lo stesso indice usato su desktop. Il pannello scorre in modo indipendente, mantiene visibile la voce corrente all'apertura e si chiude con Esc, un tocco esterno, la scelta di un link o il passaggio al contenuto con Tab. Contatti resta nella barra. Senza JavaScript o senza supporto per i popover nativi, le sette voci restano nella pagina.

Su schermi alti, Interventi e Contatti possono portare alla stessa posizione di scorrimento. In questo caso l'indice evidenzia la sezione scelta tramite link, URL diretto o cronologia. Risalendo si torna a seguire la posizione di lettura. Raggiungendo di nuovo il fondo con lo scorrimento si attiva Contatti, anche se l'URL conserva `#interventi`.

Prima di inizializzare, il runtime richiede header, indice, footer e almeno una sezione. Un template incompleto mantiene contenuto e link HTML, senza avviare l'enhancement. Dopo la misura iniziale, le notifiche di layout e navigazione vengono accorpate tramite `requestAnimationFrame`; gli observer vengono riutilizzati a geometria invariata e `aria-current` cambia soltanto quando cambia la sezione. I test verificano quattro template incompleti, il percorso dei sette frammenti, misure/mutazioni durante una raffica di eventi e correttezza dopo resize.

Senza JavaScript restano disponibili contenuto e link HTML; l'offset dell'header usa il valore CSS nominale. Il perimetro non include polyfill generali o transpiling per parser precedenti a ES2020. Riferimenti: [Array.at](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/at), [requestAnimationFrame](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame), [optional chaining](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Optional_chaining).

WebKit automatizzato non equivale a una prova su Safari/iOS installati. Firefox, browser integrati e dispositivi fisici non fanno parte della matrice verificata. La suite controlla gli stili di stampa in entrambi i motori e il numero di pagine del PDF A4 in Chromium. Screen reader, sequenza completa di tabulazione, zoom reale, anteprima di Safari e formato Letter richiedono verifiche manuali dedicate. Multilingua e RTL richiedono un'estensione esplicita del perimetro e dei controlli.

Il [protocollo manuale HAR-03](docs/verifica-manuale.md) definisce percorsi, impostazioni, criteri ed evidenze per tastiera, VoiceOver, zoom reale e stampa. I riepiloghi eseguiti sono conservati in `docs/verifiche/`; una prova bloccata o non osservabile viene dichiarata tale. Le immagini e i PDF di dettaglio possono restare in `analisi/evidenze/`, gitignored. Questi documenti non fanno parte del pacchetto pubblicato.

La [verifica nativa Safari del 4 ottobre 2026](docs/verifiche/2026-10-04-har03-native.md) registra tastiera, campioni di zoom pagina fino al 200% e PDF A4/Letter nei due temi. Sono corretti i difetti di frammentazione riscontrati nella stampa Safari, con unità a blocchi e titolo insieme alla prima esperienza. HAR-03 resta parziale per VoiceOver, scansione completa dei campioni di zoom e prova reale al 400%; I18N-01 conserva la lettura vocale pendente.

I passaggi inglesi della pagina usano `lang="en"` sui blocchi completi o sulle sole espressioni inglesi all'interno di una frase italiana. Il titolo inglese ha la lingua sull'elemento `title`; il documento e la descrizione restano italiani. Nomi propri, prodotti, acronimi e termini tecnici isolati mantengono il contesto italiano quando non rappresentano un cambio di lingua. Nei metadati non si inseriscono tag dentro le stringhe per tentare di annotarne le parti.
