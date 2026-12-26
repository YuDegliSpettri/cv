# Changelog

## Non pubblicato

- “Stampa CV” impagina i contenuti del sito su due fogli A4 con contatti, esperienze complete e autorizzazione al trattamento dei dati in fondo alla seconda pagina.
- Ridotta l’altezza della barra di navigazione. Sui piccoli schermi il menu raccoglie le sette sezioni, evidenzia quella corrente e lascia Contatti sempre visibile.
- Aggiunti al Profilo quattro risultati in evidenza in una griglia adattiva visibile solo a schermo.
- Portati nella prima schermata ruolo, responsabilità e tre dati sul profilo. Aggiunto “Stampa CV” per aprire la stampa del browser.
- Corretta la voce attiva nell'indice quando Interventi e Contatti portano allo stesso punto. Scorrendo liberamente fino in fondo si attiva Contatti.

## 2026-10-04

- Eseguiti e documentati percorsi nativi di tastiera, campioni di zoom fino al 200% e stampa Safari A4/Letter; esplicitate le prove VoiceOver e 400% ancora pendenti.
- Corretta la frammentazione print di competenze, lingue ed esperienze; titoli mantenuti con la prima voce, con layout a schermo verificato invariato.
- Aggiunti validazione HTML offline, lint CSS/JavaScript e formato uniforme con versioni fissate; dieci fixture negative verificano il gate statico locale e CI.
- Rimossi tre residui CSS inutilizzati; assegnati nome accessibile all'indice e ruolo di gruppo al riepilogo del profilo.
- Navigazione più robusta: offset dell'header misurato, indice adattivo e gestione dei limiti delle API browser.
- Layout corretto con testo al 200% e spaziatura personalizzata; migliorata la leggibilità dei contatti in stampa.
- Font distribuiti localmente con licenze, senza richieste automatiche a Google Fonts.
- Aggiunte CSP e policy `no-referrer`; limiti degli header su GitHub Pages documentati nel README.
- Introdotti 194 test browser, sette controlli di regressione, packaging degli asset e workflow CI/Pages.
- Corretta l'emulazione del movimento ridotto nel harness; quattro controlli aggiuntivi verificano la preferenza e il CSS effettivi.
- Pages collegato ad Actions e `Quality checks` obbligatorio su `main`, anche per gli amministratori, tramite pull request dei collaboratori.
- Documentati rilascio, rollback, verifica degli asset pubblicati e perimetro di supporto dei browser.
- Annotata la lingua dei passaggi inglesi, mantenendo italiano il contesto circostante.
- Conservati protocollo e risultati di verifica dell'accessibilità; corretti i titoli di sezione isolati a fondo pagina nella stampa A4/Letter.
- Eliminata la dipendenza da `Array.at` nella navigazione; gestiti i template incompleti e accorpati gli aggiornamenti, evitando riscritture della voce corrente invariata.
- Aggiunti 24 controlli di navigazione nella matrice browser e tre regressioni negative: suite completa di 222 test e dieci difetti originali verificabili.
