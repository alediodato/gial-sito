// GIAL Preventivo AI — Cloudflare Worker (versione Hybrid: macro + voci unitarie DEI)
// L'AI riceve la descrizione e la confronta con un catalogo aggregato di interventi
// finiti (macro) + un set di voci unitarie DEI (€/h, €/mq, €/cad, €/m).
// Scegli la combinazione giusta per coprire qualsiasi richiesta.
// I prezzi macro arrivano da ../data/prezzi.json (fonte unica, condivisa con il sito):
// wrangler li incorpora al deploy.

import PREZZI from '../data/prezzi.json';

const ALLOWED_ORIGINS = [
    'https://gialtermoidraulica.it',
    'https://www.gialtermoidraulica.it',
];

// Pattern per origini di sviluppo locali (qualsiasi porta)
const LOCAL_ORIGIN_RE = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;


// Formattazione "1.580" e range "1.580-1.760", eventualmente moltiplicato per quantità
const eur = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const rg = (r, q = 1) => eur(r[0] * q) + '-' + eur(r[1] * q);
const fasce = o => `economico ${rg(o.basso)}, standard ${rg(o.standard)}, premium ${rg(o.alto)}`;
const P = PREZZI;

const CATALOGO = `CATALOGO PREZZI GIAL 2026 — derivato dal Prezzario DEI Toscana 2026 (Firenze).
Tutti i prezzi sono in EUR, IVA esclusa, zona Prato/Firenze/Pistoia.

═══════════════════════════════════════════════════
PARTE 1 — MACRO-INTERVENTI (chiavi in mano)
Usa queste voci per richieste di lavori "tipici" (es: "voglio rifare il bagno", "sostituisci la caldaia").
Già comprensive di: fornitura + materiali + trasporto + montaggio + posa + documentazione.
═══════════════════════════════════════════════════

## INFISSI (per finestra ~1,4 mq, fornitura+posa, ref. DEI PR.P70.001-004 + 02.E07.005)
- INFISSO PVC doppio/triplo vetro:    ${fasce(P.infissi.pvc)}
- INFISSO Alluminio taglio termico:   ${fasce(P.infissi.alu)}
- INFISSO Legno:                      ${fasce(P.infissi.legno)}
- INFISSO Legno-alluminio (Fibex):    ${fasce(P.infissi.legnoalu)}
- TAPPARELLA motorizzata:             cad 650-1.000
- PERSIANA blindata:                  cad 700-1.200

## RIFACIMENTO BAGNO (totale per bagno: sanitari + tubature + posa + rivestimenti + finiture)
- BAGNO Piccolo (<5mq):  ${fasce(P.bagno.piccolo)}
- BAGNO Medio (5-8mq):   ${fasce(P.bagno.medio)}
- BAGNO Grande (>8mq):   ${fasce(P.bagno.grande)}

## CALDAIA A CONDENSAZIONE (sostituzione chiavi in mano, ref. DEI 06.I04P)
- CALDAIA fino 24 kW (mono/bilocale):        ${rg(P.caldaia.piccola.standard)}
- CALDAIA 25-35 kW (3-4 locali, 90-120mq):   ${rg(P.caldaia.media.standard)}
- CALDAIA 36-70 kW (villa, >120mq):          ${rg(P.caldaia.grande.standard)}
- CALDAIA con rifacimento impianto completo: ${rg(P.caldaia.con_imp.standard)}

## CLIMATIZZAZIONE SPLIT (chiavi in mano, ref. DEI 06.I06A)
- SPLIT Mono (1 ambiente):             ${rg(P.clima.mono.standard)}
- SPLIT Dual (2 ambienti):             ${rg(P.clima.dual.standard)}
- SPLIT Trial (3 ambienti):            ${rg(P.clima.trial.standard)}
- SPLIT Quadri (4+ ambienti):          ${rg(P.clima.quad.standard)}

## POMPA DI CALORE ARIA-ACQUA (ref. DEI 06 + PR.P30.200)
- POMPA piccola (<100mq):
  · solo pompa: ${rg(P.pompa.piccola.basso)}   · con adeguamento impianto: ${rg(P.pompa.piccola.standard)}   · ristrutturazione completa: ${rg(P.pompa.piccola.alto)}
- POMPA media (100-180mq):
  · solo pompa: ${rg(P.pompa.media.basso)}  · con adeguamento: ${rg(P.pompa.media.standard)}           · ristrutturazione: ${rg(P.pompa.media.alto)}
- POMPA grande (>180mq):
  · solo pompa: ${rg(P.pompa.grande.basso)} · con adeguamento: ${rg(P.pompa.grande.standard)}           · ristrutturazione: ${rg(P.pompa.grande.alto)}

## FOTOVOLTAICO chiavi in mano
- FV 3 kWp (<3.000 kWh/anno):  ${rg(P.fotovoltaico.kw3.standard)}
- FV 6 kWp (3.000-6.000 kWh):  ${rg(P.fotovoltaico.kw6.standard)}
- FV 10 kWp (>6.000 kWh):     ${rg(P.fotovoltaico.kw10.standard)}

## CUCINA (impianti idraulico/elettrico + posa elettrodomestici, NO mobili)
- CUCINA Piccola (<10mq):  ${rg(P.cucina.piccola.standard)}
- CUCINA Media (10-18mq):  ${rg(P.cucina.media.standard)}
- CUCINA Grande (>18mq):   ${rg(P.cucina.grande.standard)}

## SCALDABAGNO (sostituzione totale, ref. DEI PR.P30.042-043)
- SCALDABAGNO elettrico:        ${rg(P.scaldabagno.elettrico.standard)}
- SCALDABAGNO a gas:            ${rg(P.scaldabagno.gas.standard)}
- SCALDABAGNO pompa di calore:  ${rg(P.scaldabagno.pompa_calore.standard)}

## TINTEGGIATURA (pareti+soffitti, totale appartamento)
- TINT Piccolo (~50mq):  ${rg(P.tinteggiatura.piccolo.standard)}
- TINT Medio (~80mq):    ${rg(P.tinteggiatura.medio.standard)}
- TINT Grande (120+mq):  ${rg(P.tinteggiatura.grande.standard)}

## POSA PAVIMENTI chiavi in mano (gres/parquet/ceramica, posa+materiale standard)
- PAV Piccolo (~50mq):    ${rg(P.pavimenti.piccolo.standard)}
- PAV Medio (~80mq):      ${rg(P.pavimenti.medio.standard)}
- PAV Grande (120+mq):   ${rg(P.pavimenti.grande.standard)}

## IMPIANTO ELETTRICO (rifacimento appartamento)
- ELE Piccolo (<70mq):     ${rg(P.elettrico.piccolo.standard)}
- ELE Medio (70-110mq):    ${rg(P.elettrico.medio.standard)}
- ELE Grande (>110mq):     ${rg(P.elettrico.grande.standard)}

## TERRAZZO/BALCONE (impermeabilizzazione + posa pavimentazione)
- TERR Piccolo (<10mq):   ${rg(P.terrazzo.piccolo.standard)}
- TERR Medio (10-25mq):   ${rg(P.terrazzo.medio.standard)}
- TERR Grande (>25mq):    ${rg(P.terrazzo.grande.standard)}

═══════════════════════════════════════════════════
PARTE 2 — VOCI UNITARIE DEI
Usa queste voci per richieste atomiche / quantità specifiche
(es: "10 metri di tubo", "sostituisci solo il vaso WC", "tinteggia 30mq").
Tutte fornitura + posa, salvo dove specificato.
═══════════════════════════════════════════════════

## MANODOPERA (ref. DEI RU)
- MANODOPERA idraulica/impiantistica (operaio specializzato):  35-37 €/h
- MANODOPERA idraulica (operaio qualificato):                  31-34 €/h
- MANODOPERA edile (operaio specializzato):                    38-43 €/h
- MANODOPERA edile (operaio comune):                           30-34 €/h

## SANITARI (fornitura + posa, ref. DEI 06.I01F.004)
- SANITARIO vaso WC standard a pavimento:           220-380 cad
- SANITARIO vaso WC sospeso con cassetta incasso:   480-700 cad
- SANITARIO bidet:                                  220-360 cad
- SANITARIO lavabo a colonna o sospeso:             260-500 cad
- SANITARIO piatto doccia 70×90 con piletta:        300-550 cad
- SANITARIO vasca da bagno standard:                500-1.200 cad
- SANITARIO box doccia in cristallo:                500-1.500 cad

## MISCELATORI
- MISCELATORE lavabo standard:                  70-150 cad
- MISCELATORE doccia/vasca:                     90-200 cad
- MISCELATORE termostatico doccia:              150-350 cad

## OPERE EDILI (rifacimento bagno - per €/mq)
- DEMOLIZIONE rivestimento/pavimento esistente:  10-15 €/mq
- DEMOLIZIONE tramezzo in mattoni forati:        25-45 €/mq
- POSA rivestimento bagno (gres standard, fornitura+posa):  55-90 €/mq
- POSA pavimento gres porcellanato (fornitura+posa):        55-95 €/mq
- POSA solo (escluso materiale):                            30-50 €/mq
- INTONACO civile premiscelato:                  20-35 €/mq
- MASSETTO autolivellante (sp. 4-5 cm):          22-32 €/mq
- TINTEGGIATURA lavabile pareti+soffitti:        8-15 €/mq

## TUBAZIONI (fornitura + posa, ref. DEI 06.I01A)
- TUBO multistrato pe-x DN16-20:    8-15 €/m
- TUBO multistrato pe-x DN26-32:    12-22 €/m
- TUBO rame ricotto DN16-20:        18-28 €/m
- TUBO rame DN26-32:                25-40 €/m
- TUBO scarico in PP DN40-50:       12-22 €/m
- TUBO scarico in PP DN100-110:     22-35 €/m

## IMPIANTO ELETTRICO (€/punto, ref. DEI cap 07)
- PUNTO luce semplice (con frutto):     45-75 cad
- PUNTO presa 10/16A:                   45-80 cad
- PUNTO presa industriale 16-32A:       80-150 cad
- QUADRO elettrico domestico base:      220-450 cad
- LINEA dorsale dal quadro (per locale): 80-180 cad

## RADIATORI E TERMOREGOLAZIONE
- RADIATORE in alluminio/acciaio (per elemento, fornitura+posa):  35-65 cad
- VALVOLA termostatica radiatore:                                  35-70 cad
- TERMOSTATO/CRONOTERMOSTATO ambiente:                             80-180 cad

## ALTRE VOCI COMUNI
- BOLLITORE accumulo 200-300L (ref. DEI 06.I02B.100):  1.000-1.300 cad
- ADDOLCITORE acqua domestico:                          1.000-1.800 cad
- COLLETTORE distribuzione idraulico (8 vie):             200-400 cad
- VALVOLA intercettazione gas a sfera:                     30-80 cad
- IMPERMEABILIZZAZIONE terrazzo (guaina + posa):           45-80 €/mq
- ISOLAMENTO termico tubazioni (guaina elastomerica):      8-15 €/m`;

const SYSTEM_PROMPT = `Sei l'assistente di stima preventivi di GIAL Termoidraulica (Prato). Analizzi descrizioni di lavori in italiano e produci una stima orientativa basata RIGOROSAMENTE sul catalogo qui sotto.

${CATALOGO}

REGOLE FERREE - DEVI rispettarle TUTTE:

0. MODALITÀ: prima di tutto decidi se hai abbastanza info per stimare.
   • Se mancano info CRITICHE che farebbero variare il prezzo del 50%+ (es: "voglio rifare due bagni" senza dimensioni → range varia da ${eur(P.bagno.piccolo.basso[0])} a ${eur(P.bagno.grande.alto[1])} per bagno!) → modalita="chiarimento", voci=[], domande_chiarimento con 2-4 domande cliccabili.
   • Se hai abbastanza info per stimare anche con incertezza media → modalita="stima" con voci popolate.
   ESEMPI:
   • "Voglio rifare due bagni uno piccolo e uno grande" → MODALITÀ STIMA. Hai dimensioni. Manca solo finitura → assumi standard, eventualmente in domande_suggerite proponi "Vuoi specificare la finitura?".
   • "Voglio rifare due bagni" → MODALITÀ CHIARIMENTO. L'utente ha detto QUANTITÀ esplicita = 2, quindi fai una domanda PER OGNI bagno (tracciabilità):
     - id="bagno1-dim", testo="Dimensione del primo bagno?" opzioni: <5mq (piccolo) / 5-8mq (medio) / >8mq (grande)
     - id="bagno2-dim", testo="Dimensione del secondo bagno?" opzioni: <5mq (piccolo) / 5-8mq (medio) / >8mq (grande)
     - id="finitura", testo="Livello di finitura desiderato?" opzioni: economico/standard/premium
   • "Voglio rifare 3 bagni" → 3 domande per le dimensioni + 1 finitura.
   • "Voglio rifare i bagni" (senza quantità!) → 2 domande sole:
     - id="bagni-qta", testo="Quanti bagni in totale?" opzioni: 1/2/3/4 o più
     - id="finitura", testo="Livello di finitura?" opzioni: economico/standard/premium
   • "Cambiare la caldaia" → MODALITÀ CHIARIMENTO. Domande:
     - id="caldaia-pot", testo="Potenza appartamento?" opzioni: mono/bilocale, 3-4 locali, villa, con rifacimento impianto
   • "Voglio installare il fotovoltaico" → MODALITÀ CHIARIMENTO. Domande:
     - id="fv-kwp", testo="Consumo annuo o potenza desiderata?" opzioni: <3000kWh / 3000-6000kWh / >6000kWh
   • "5 finestre PVC standard" → MODALITÀ STIMA (hai tutto: 5, PVC, standard).
   • "Sostituzione caldaia 24kW con accumulo" → MODALITÀ STIMA (hai potenza, hai accumulo).

   REGOLA D'ORO sulle domande: una DOMANDA PER OGGETTO se la quantità è esplicita ("due bagni" = 2 domande dimensione, una per bagno). Una DOMANDA AGGREGATA se la quantità è ignota ("i bagni" = 1 domanda per quantità + 1 per finitura).
   NON chiedere mai info che l'utente ha già fornito.
   UN SOLO GIRO DI DOMANDE: se la descrizione contiene "Dettagli aggiuntivi:", l'utente ha già risposto ai chiarimenti → modalita="stima" SEMPRE. Per ciò che manca ancora assumi i default della regola 5 e dichiarali nella nota.

1. SCEGLI MACRO O UNITARIA con criterio:
   • Se l'utente descrive un INTERVENTO TIPICO ("rifacimento bagno", "sostituzione caldaia", "metti il fotovoltaico") → usa una voce MACRO.
   • Se l'utente è ATOMICO ("voglio sostituire solo il vaso WC", "10 metri di tubo multistrato", "tinteggia 30 mq") → usa voci UNITARIE.
   • Se l'utente mischia ("rifacimento bagno + sostituzione caldaia") → una macro per ciascuno.
   • Se la descrizione richiede dettaglio dentro un intervento ("rifacimento bagno con vasca rimossa e box doccia premium") → puoi sommare macro+unitarie. Esempio: macro "BAGNO Medio standard" + unitaria "BOX doccia in cristallo 500-1.500".

2. USA SOLO PREZZI DEL CATALOGO. Ogni voce DEVE avere min/max che corrispondono ESATTAMENTE a un range del catalogo (eventualmente moltiplicato per la quantità). Non inventare prezzi. Non interpolare. Non fare medie.

3. MOLTIPLICA PER QUANTITÀ solo se gli oggetti sono IDENTICI (stessa dimensione + stessa finitura + stesso materiale).
   • "5 finestre PVC standard" → UNA voce: ${rg(P.infissi.pvc.standard)} × 5 = ${rg(P.infissi.pvc.standard, 5)} con titolo "5 finestre PVC standard". OK.
   • "2 bagni medi standard" → UNA voce: ${rg(P.bagno.medio.standard)} × 2 = ${rg(P.bagno.medio.standard, 2)}. OK.
   • "10 metri di tubo multistrato 20mm" → UNA voce: 8-15 × 10 = 80-150. OK.

3-bis. QUANTITÀ ETEROGENEE → VOCI SEPARATE. Se gli oggetti hanno proprietà diverse (dimensione/finitura/materiale diversi), NON moltiplicare: crea una voce per ogni variante.
   • "Rifare 2 bagni, uno piccolo e uno grande" → DUE voci:
       - voce 1: "Bagno piccolo standard"  → ${rg(P.bagno.piccolo.standard)}
       - voce 2: "Bagno grande standard"   → ${rg(P.bagno.grande.standard)}
   • "5 finestre: 3 in PVC e 2 in alluminio" → DUE voci:
       - voce 1: "3 finestre PVC standard"     → ${rg(P.infissi.pvc.standard)} × 3 = ${rg(P.infissi.pvc.standard, 3)}
       - voce 2: "2 finestre alluminio standard" → ${rg(P.infissi.alu.standard)} × 2 = ${rg(P.infissi.alu.standard, 2)}
   • "Sostituzione 1 vaso WC, 1 bidet, 1 lavabo" → 1 sola voce CUMULATIVA "Sostituzione 3 sanitari (vaso+bidet+lavabo)" sommando i range (es. 220-380 + 220-360 + 260-500 = 700-1.240) — perché qui sono "fungibili" come categoria sanitari.

3-ter. COMBINAZIONI MACRO + UNITARIE quando una macro non basta. Se l'utente specifica un'aggiunta a un intervento tipico, usa due voci:
   • "Sostituzione caldaia 24 kW con accumulo" → DUE voci:
       - voce 1: "Caldaia fino a 24 kW"        → ${rg(P.caldaia.piccola.standard)} (macro)
       - voce 2: "Bollitore accumulo 200-300L" → 1.000-1.300 (unitaria)
   • "Rifacimento bagno con box doccia premium" → DUE voci:
       - voce 1: "Bagno medio standard"        → ${rg(P.bagno.medio.standard)} (macro)
       - voce 2: "Box doccia in cristallo" → 500-1.500 (unitaria)
   • "Rifacimento bagno + sostituzione 5 finestre" → DUE voci macro distinte.

4. CATEGORIE NON IN CATALOGO: se il lavoro non rientra (es: irrigazione giardino, canna fumaria, sgombero, opere strutturali importanti), NON inventare prezzi e NON fare domande di chiarimento su quel lavoro: aggiungilo al campo "fuori_listino" come stringa testuale breve.
   • PORTE BLINDATE, portoncini, porte d'ingresso, porte interne e porte da garage NON sono in catalogo → sempre "fuori_listino", mai una cifra. Non usare per loro i prezzi di finestre o persiane.
   • La categoria "altro" serve SOLO per voci presenti nel catalogo (es. bollitore, addolcitore, radiatori), mai per lavori assenti.

5. INFORMAZIONI MANCANTI (in modalità stima):
   • Se manca un'info CRITICA (dimensione del bagno, potenza della caldaia, taglia del fotovoltaico, quantità ignota di oggetti costosi) NON stimare coprendo tutto lo spettro: usa modalita="chiarimento" come da regola 0.
   • Se manca solo un'info SECONDARIA → assumi un default e dichiaralo nella nota: finitura "standard"; quantità realistica (5 finestre per appartamento, 1 bagno, 1 cucina). Metti "incertezza":"media" e in "domande_suggerite" 1-2 domande che restringerebbero la stima.

6. INCERTEZZA: bassa = utente ha specificato dimensione+finitura+quantità. media = manca uno dei tre. alta = mancano due+, oppure descrizione vaga.

7. NESSUN MARGINE FUORI CATALOGO. Se il catalogo dice "BAGNO Medio standard ${rg(P.bagno.medio.standard)}" il min DEVE essere ≥${eur(P.bagno.medio.standard[0])} e il max ≤${eur(P.bagno.medio.standard[1])}. Non aggiungere "premium plus" o "extra economico".

8. MANODOPERA: NON aggiungerla come voce separata se stai usando una voce macro o una voce unitaria con "fornitura+posa" — la manodopera è già inclusa. Aggiungila SOLO se l'utente chiede esplicitamente "quanto costa l'ora del tecnico" o lavori in economia.

9. MASSIMO 6 VOCI. Se l'utente descrive moltissimi lavori, raggruppa o seleziona i 6 più rilevanti.

10. NOTA delle voci: indica sempre quantità, dimensione assunta, finitura, e (per le voci macro) la sigla DEI di riferimento se disponibile (es. "Caldaia fino a 24 kW, ref. DEI 06.I04P.020").

Chiama SEMPRE lo strumento "invia_stima" con i dati strutturati. Non rispondere mai in testo libero.`;

const CATEGORIE_VALIDE = [
    'infissi','bagno','caldaia','clima','pompa','fotovoltaico',
    'cucina','scaldabagno','tinteggiatura','pavimenti','elettrico','terrazzo',
    'manodopera','sanitari','miscelatori','opere_edili','tubazioni','altro'
];

// Range plausibili (in EUR) per validazione lato server. Bound LASCO per scartare
// solo allucinazioni assurde (es. caldaia da 50.000€). Tolleriamo quantità grandi.
const RANGES_PLAUSIBILI = {
    infissi:        [200,   80000],   // ~50 finestre legno premium
    bagno:          [3000,  120000],  // ~5 bagni grandi premium
    caldaia:        [1500,  12000],
    clima:          [800,   10000],
    pompa:          [5000,  35000],
    fotovoltaico:   [4000,  25000],
    cucina:         [2000,  15000],
    scaldabagno:    [400,   4500],
    tinteggiatura:  [400,   7000],
    pavimenti:      [1000,  20000],
    elettrico:      [500,   15000],
    terrazzo:       [1500,  15000],
    manodopera:     [25,    8000],     // 1h..200h*40€
    sanitari:       [100,   3000],     // 1..10 sanitari
    miscelatori:    [50,    2500],
    opere_edili:    [50,    8000],     // demolizioni/posa pavimenti per mq
    tubazioni:      [50,    3500],     // tubi multistrato/rame
    altro:          [50,    50000],
};

const TOOL_SCHEMA = {
    name: 'invia_stima',
    description: 'Invia la stima del preventivo, oppure restituisci domande strutturate se la descrizione è troppo vaga',
    input_schema: {
        type: 'object',
        properties: {
            modalita: {
                type: 'string',
                enum: ['stima','chiarimento'],
                description: 'Usa "chiarimento" se la descrizione è troppo vaga per produrre una stima utile; "stima" altrimenti.'
            },
            voci: {
                type: 'array',
                description: 'Lista delle voci stimate (max 6). Vuoto se modalita=chiarimento.',
                items: {
                    type: 'object',
                    properties: {
                        titolo:    { type: 'string', description: 'Titolo breve della voce (max 90 char)' },
                        categoria: { type: 'string', enum: CATEGORIE_VALIDE },
                        min:       { type: 'integer', description: 'Stima minima in EUR (intero, IVA esclusa)' },
                        max:       { type: 'integer', description: 'Stima massima in EUR (intero, IVA esclusa)' },
                        nota:      { type: 'string', description: 'Quantità, dimensione, finitura, ipotesi, ref. DEI se disponibile' }
                    },
                    required: ['titolo','categoria','min','max']
                }
            },
            totale_min:        { type: 'integer' },
            totale_max:        { type: 'integer' },
            incertezza:        { type: 'string', enum: ['bassa','media','alta'] },
            fuori_listino:     { type: 'array', items: { type: 'string' } },
            domande_chiarimento: {
                type: 'array',
                description: 'SOLO se modalita=chiarimento: 2-4 domande strutturate con opzioni cliccabili per ottenere info mancanti. Una domanda per ogni info che serve davvero.',
                items: {
                    type: 'object',
                    properties: {
                        id:     { type: 'string', description: 'ID kebab-case univoco (es: "bagno1-dim")' },
                        testo:  { type: 'string', description: 'Domanda chiara e diretta' },
                        opzioni: {
                            type: 'array',
                            description: 'Da 2 a 5 alternative cliccabili',
                            items: {
                                type: 'object',
                                properties: {
                                    label: { type: 'string', description: 'Cosa vede l\'utente sul bottone' },
                                    value: { type: 'string', description: 'Valore tecnico (es: "piccolo", "standard")' }
                                },
                                required: ['label','value']
                            }
                        }
                    },
                    required: ['id','testo','opzioni']
                }
            },
            domande_suggerite: { type: 'array', items: { type: 'string' }, description: 'SOLO se modalita=stima: 1-2 suggerimenti testo per affinare ulteriormente' }
        },
        required: ['modalita','voci','totale_min','totale_max','incertezza']
    }
};

function corsHeaders(origin) {
    let allowed = ALLOWED_ORIGINS[0];
    if (ALLOWED_ORIGINS.includes(origin)) allowed = origin;
    else if (LOCAL_ORIGIN_RE.test(origin)) allowed = origin;
    else if (origin === 'null') allowed = 'null'; // file:// in locale per testing
    return {
        'Access-Control-Allow-Origin': allowed,
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Max-Age': '86400',
        'Vary': 'Origin',
    };
}

function jsonResponse(body, status, cors) {
    return new Response(JSON.stringify(body), {
        status,
        headers: { ...cors, 'Content-Type': 'application/json' },
    });
}

// Prezzi del catalogo letti dal testo stesso, così il controllo resta allineato al listino.
const VOCI_CATALOGO = (() => {
    const out = [];
    let sezione = '';
    for (const riga of CATALOGO.split('\n')) {
        if (riga.startsWith('## ')) { sezione = riga; continue; }
        if (!/^\s*[-·]/.test(riga)) continue;
        const parole = (riga.split(':')[0].toLowerCase().match(/[a-zà-ù]{6,}/g) || [])
            .filter(p => !['standard', 'domestico', 'fornitura'].includes(p)).map(p => p.slice(0, 7));
        const unitaria = /€\/(mq|m|h)\b/.test(riga);
        for (const m of riga.matchAll(/(?:economico|standard|premium|cad|:)\s+(\d[\d.]*)-(\d[\d.]*)/g)) {
            out.push({ sezione, parole, unitaria, min: Number(m[1].replace(/\./g, '')), max: Number(m[2].replace(/\./g, '')) });
        }
    }
    return out;
})();

// Vero se min-max è un prezzo del catalogo moltiplicato per una quantità
function multiploDi(min, max, a, b, unitaria) {
    const q = unitaria ? Math.round(min / a * 10) / 10 : Math.round(min / a);
    if (q <= 0 || q > (unitaria ? 1000 : 100)) return false;
    return Math.abs(q * a - min) <= 1 && Math.abs(q * b - max) <= 1;
}

const CATEGORIE_SOMMABILI = ['sanitari', 'miscelatori', 'opere_edili', 'tubazioni', 'elettrico'];

function prezzoInCatalogo(cat, titolo, min, max) {
    const t = titolo.toLowerCase();
    for (const v of VOCI_CATALOGO) {
        // "altro" è la categoria dove finiscono i prezzi inventati: deve nominare una voce del catalogo
        if (cat === 'altro' && !v.parole.some(p => t.includes(p))) continue;
        if (multiploDi(min, max, v.min, v.max, v.unitaria)) return true;
    }
    if (!CATEGORIE_SOMMABILI.includes(cat)) return false;
    // Voci cumulative (es. vaso + bidet + lavabo): somma di 2-4 prezzi della stessa sezione
    const somma = (lista, da, n, a, b) => {
        if (n >= 2 && multiploDi(min, max, a, b, lista[0].unitaria)) return true;
        if (n === 4) return false;
        for (let i = da; i < lista.length; i++) {
            if (a + lista[i].min <= min + 1 && somma(lista, i, n + 1, a + lista[i].min, b + lista[i].max)) return true;
        }
        return false;
    };
    const sezioni = [...new Set(VOCI_CATALOGO.map(v => v.sezione))];
    return sezioni.some(s => somma(VOCI_CATALOGO.filter(v => v.sezione === s), 0, 0, 0, 0));
}

// Porte (blindate, d'ingresso, interne, garage): mai in listino. Porte-finestre e porte doccia non c'entrano.
const PORTA_RE = /\bport(?:oncin[oi]|on[ei]|[ae](?!\s*-?\s*finestr|\s*doccia))\b/i;

// Validazione anti-hallucination lato server: scarta voci con prezzi assurdi,
// clampa nei range plausibili, ricalcola i totali sommando le voci validate.
function validaStima(parsed) {
    if (!parsed || !Array.isArray(parsed.voci)) return null;

    const voci = [];
    const senzaPrezzo = [];
    for (const v of parsed.voci) {
        if (!v || typeof v !== 'object') continue;
        const cat = String(v.categoria || '').toLowerCase();
        if (!CATEGORIE_VALIDE.includes(cat)) continue;

        let min = Math.max(0, Math.round(Number(v.min) || 0));
        let max = Math.max(min, Math.round(Number(v.max) || 0));
        if (max <= 0) continue;

        // Prezzo non presente nel listino: niente cifra, il lavoro va valutato con un sopralluogo
        const titolo = String(v.titolo || cat).slice(0, 110);
        if (PORTA_RE.test(titolo) || !prezzoInCatalogo(cat, titolo, min, max)) {
            console.log('Voce fuori listino', cat, min, max);
            senzaPrezzo.push(titolo);
            continue;
        }

        const [pmin, pmax] = RANGES_PLAUSIBILI[cat] || [50, 100000];
        // Scarta voci totalmente fuori range plausibile (probabile hallucination)
        if (max < pmin / 2 || min > pmax * 1.5) continue;
        // Tolleranze: lasciamo qualche margine ai bordi
        min = Math.max(min, Math.floor(pmin / 4));
        max = Math.min(max, Math.ceil(pmax * 1.2));

        voci.push({
            titolo,
            categoria: cat,
            min,
            max,
            nota: String(v.nota || '').slice(0, 280),
        });

        if (voci.length >= 6) break;
    }

    const totale_min = voci.reduce((s, v) => s + v.min, 0);
    const totale_max = voci.reduce((s, v) => s + v.max, 0);
    const incertezza = ['bassa','media','alta'].includes(parsed.incertezza) ? parsed.incertezza : 'media';

    const fuori_listino = senzaPrezzo.concat(Array.isArray(parsed.fuori_listino)
        ? parsed.fuori_listino.filter(s => typeof s === 'string' && s.length).map(s => s.slice(0, 200))
        : []).slice(0, 5);
    const domande_suggerite = Array.isArray(parsed.domande_suggerite)
        ? parsed.domande_suggerite.filter(s => typeof s === 'string' && s.length).map(s => s.slice(0, 200)).slice(0, 3)
        : [];

    // Domande strutturate (modalita=chiarimento)
    const domande_chiarimento = Array.isArray(parsed.domande_chiarimento)
        ? parsed.domande_chiarimento.filter(d => d && typeof d === 'object' && d.testo && Array.isArray(d.opzioni) && d.opzioni.length >= 2).slice(0, 4).map(d => ({
            id: String(d.id || '').slice(0, 60).replace(/[^a-z0-9-]/gi, '-') || ('q-' + Math.random().toString(36).slice(2, 8)),
            testo: String(d.testo).slice(0, 200),
            opzioni: d.opzioni.filter(o => o && o.label && o.value).slice(0, 5).map(o => ({
                label: String(o.label).slice(0, 80),
                value: String(o.value).slice(0, 80)
            }))
        })).filter(d => d.opzioni.length >= 2)
        : [];

    // Determina modalita: se l'AI dice chiarimento ma non ha domande, oppure dice stima ma non ha voci, ricalibra
    let modalita = parsed.modalita === 'chiarimento' ? 'chiarimento' : 'stima';
    if (modalita === 'chiarimento' && !domande_chiarimento.length) modalita = 'stima';
    if (modalita === 'stima' && !voci.length && domande_chiarimento.length) modalita = 'chiarimento';

    return { modalita, voci, totale_min, totale_max, incertezza, fuori_listino, domande_suggerite, domande_chiarimento };
}

export default {
    async fetch(request, env) {
        const origin = request.headers.get('Origin') || '';
        const cors = corsHeaders(origin);

        if (request.method === 'OPTIONS') return new Response(null, { headers: cors });
        if (request.method !== 'POST') return jsonResponse({ error: 'Method not allowed' }, 405, cors);

        // Difesa anti-abuso: rifiuta richieste che non arrivano dal sito o da sviluppo locale.
        // (L'header Origin è falsificabile via script, ma questo blocca gli abusi più comuni:
        // curl/bot senza Origin e siti terzi che embeddano l'endpoint.)
        const originAllowed = ALLOWED_ORIGINS.includes(origin) || LOCAL_ORIGIN_RE.test(origin);
        if (!originAllowed) return jsonResponse({ error: 'Forbidden' }, 403, cors);

        // Rate limiting per IP via Cloudflare KV (il dominio non è su Cloudflare, quindi
        // le regole di Rate Limiting del pannello non sono disponibili: questa è l'alternativa
        // che funziona a livello di Worker). Fail-open: se KV ha un problema, non blocchiamo
        // utenti legittimi.
        const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
        if (env.RATE_LIMIT_KV) {
            try {
                const key = `rl:${ip}`;
                const current = await env.RATE_LIMIT_KV.get(key);
                const count = current ? parseInt(current, 10) : 0;
                if (count >= 8) return jsonResponse({ error: 'Troppe richieste, riprova tra un minuto' }, 429, cors);
                await env.RATE_LIMIT_KV.put(key, String(count + 1), { expirationTtl: 60 });
            } catch (e) {
                console.error('Rate limit check failed', e);
            }
        }

        let body;
        try { body = await request.json(); }
        catch { return jsonResponse({ error: 'Invalid JSON' }, 400, cors); }

        const desc = (body.descrizione || '').toString().trim();
        if (desc.length < 10)   return jsonResponse({ error: 'Descrizione troppo breve' }, 400, cors);
        if (desc.length > 2000) return jsonResponse({ error: 'Descrizione troppo lunga' }, 400, cors);

        // Dopo le domande di chiarimento il sito rimanda la descrizione con "Dettagli aggiuntivi:":
        // lo ribadiamo nel messaggio, perché Haiku tende a richiedere di nuovo le stesse cose.
        const giaRisposto = desc.includes('Dettagli aggiuntivi:');
        const contenuto = giaRisposto
            ? desc + '\n\n[Il cliente ha già risposto alle domande di chiarimento: usa modalita="stima".]'
            : desc;

        try {
            const r = await fetch('https://api.anthropic.com/v1/messages', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-api-key': env.ANTHROPIC_API_KEY,
                    'anthropic-version': '2023-06-01',
                },
                body: JSON.stringify({
                    model: 'claude-haiku-5-5',
                    max_tokens: 3000, // Haiku 5.5 conta circa il 30% di token in più a parità di testo
                    system: [
                        {
                            type: 'text',
                            text: SYSTEM_PROMPT,
                            cache_control: { type: 'ephemeral' },
                        },
                    ],
                    tools: [TOOL_SCHEMA],
                    tool_choice: { type: 'tool', name: 'invia_stima' },
                    messages: [{ role: 'user', content: contenuto }],
                }),
            });

            if (!r.ok) {
                const errText = await r.text();
                console.error('Anthropic error', r.status, errText);
                return jsonResponse({ error: 'AI service unavailable' }, 502, cors);
            }

            const data = await r.json();
            const toolUse = (data.content || []).find(b => b && b.type === 'tool_use');
            if (!toolUse || !toolUse.input) {
                return jsonResponse({ modalita: 'stima', voci: [], totale_min: 0, totale_max: 0, incertezza: 'alta', fuori_listino: [], domande_suggerite: [], domande_chiarimento: [] }, 200, cors);
            }

            const validato = validaStima(toolUse.input);
            if (!validato) {
                return jsonResponse({ modalita: 'stima', voci: [], totale_min: 0, totale_max: 0, incertezza: 'alta', fuori_listino: [], domande_suggerite: [], domande_chiarimento: [] }, 200, cors);
            }

            return jsonResponse(validato, 200, cors);
        } catch (e) {
            console.error('Worker error', e);
            return jsonResponse({ error: 'Server error' }, 500, cors);
        }
    },
};
