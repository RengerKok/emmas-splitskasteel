import { useRef, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import type { Progress } from './types';
import { createKitchenProblem, decorate, kitchenJumpChoices, KITCHEN_ITEMS, recordKitchenAttempt } from './kitchen';
import type { Bake, KitchenSlot } from './kitchen';
import './kitchen.css';

type View = 'menu' | 'lesson' | 'practice' | 'finished' | 'decorate';
type Practice = 'bakplaat' | 'sprongen' | 'bestelling';
const ROUND_LENGTH = 4;
const SLOTS: { id: KitchenSlot; title: string }[] = [
  { id: 'icing', title: 'Glazuur' }, { id: 'topping', title: 'Strooisels' }, { id: 'decoration', title: 'Bovenop' },
];

function Blocks({ groups, perGroup }: { groups: number; perGroup: number }) {
  return <div className="kitchen-blocks" aria-label={`${groups} groepjes van ${perGroup} blokjes`}>
    {Array.from({ length: groups }, (_, group) => <div className="kitchen-block-group" key={group}>
      {Array.from({ length: perGroup }, (_, block) => <span className="kitchen-block" key={block} aria-hidden="true" />)}
    </div>)}
  </div>;
}

function BakingArt({ bake, design }: { bake: Bake; design: Partial<Record<KitchenSlot, string>> }) {
  const icing = design.icing === 'chocolate-icing' ? '#9a5c4c' : design.icing === 'mint-icing' ? '#84d6bd' : '#f79cc2';
  const topping = KITCHEN_ITEMS.find((item) => item.id === design.topping);
  const decoration = KITCHEN_ITEMS.find((item) => item.id === design.decoration);
  return <div className={`baking-art ${bake}`} aria-label={`${bake === 'cake' ? 'Taart' : 'Cupcake'} met ${[design.icing, design.topping, design.decoration].map((id) => KITCHEN_ITEMS.find((item) => item.id === id)?.name).filter(Boolean).join(', ')}`}>
    <div className="baking-decoration" aria-hidden="true">{decoration?.icon ?? '✨'}</div>
    <div className="baking-icing" style={{ background: icing }}><span aria-hidden="true">{topping ? `${topping.icon} ${topping.icon} ${topping.icon}` : ''}</span></div>
    <div className="baking-base" /><div className="baking-plate" />
  </div>;
}

export default function CastleKitchen({ progress, setProgress, onHome, storageError }: {
  progress: Progress;
  setProgress: Dispatch<SetStateAction<Progress>>;
  onHome: () => void;
  storageError: string;
}) {
  const [view, setView] = useState<View>('menu');
  const [table, setTable] = useState(1);
  const [practice, setPractice] = useState<Practice>('bakplaat');
  const [problem, setProblem] = useState(() => createKitchenProblem(1));
  const [plates, setPlates] = useState(0);
  const [jumps, setJumps] = useState(0);
  const [step, setStep] = useState(0);
  const [entry, setEntry] = useState('');
  const [hint, setHint] = useState(false);
  const [correct, setCorrect] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [bake, setBake] = useState<Bake>('cake');
  const answered = useRef(false);
  const total = problem.groups * problem.perGroup;
  const nextItem = KITCHEN_ITEMS.find((item) => item.needed > progress.kitchen.correct);

  function question(nextTable: number, previous = false) {
    const next = createKitchenProblem(nextTable, Math.random, previous ? problem : undefined);
    setProblem(next);
    setPlates(0);
    setJumps(0);
    setEntry('');
    setHint(false);
    setCorrect(false);
    setFeedback('');
    answered.current = false;
  }

  function start(mode: Practice) {
    setPractice(mode);
    setStep(0);
    question(table);
    setView('practice');
  }

  function submit(good: boolean, message: string) {
    if (answered.current) return;
    if (good) answered.current = true;
    setProgress((current) => ({ ...current, kitchen: recordKitchenAttempt(current.kitchen, problem.perGroup, good) }));
    if (!good) {
      setFeedback(message);
      return;
    }
    setCorrect(true);
    const unlocked = KITCHEN_ITEMS.find((item) => item.needed === progress.kitchen.correct + 1);
    const explanation = `${Array.from({ length: problem.groups }, () => problem.perGroup).join(' + ')} = ${total}.`;
    setFeedback(`${explanation} ${unlocked ? `Hoera! Je hebt ${unlocked.name} verdiend! 🎉` : 'Goed gedaan, bakprinses! 🌟'}`);
  }

  function jump(value: number) {
    if (correct || answered.current) return;
    if (value !== (jumps + 1) * problem.perGroup) {
      submit(false, `Bijna! Spring vanaf ${jumps * problem.perGroup} nog ${problem.perGroup} verder. Probeer opnieuw. 💖`);
      return;
    }
    const next = jumps + 1;
    setJumps(next);
    setFeedback('');
    if (next === problem.groups) submit(true, '');
  }

  function checkAnswer() {
    if (!entry) return;
    const groupsReady = practice !== 'bakplaat' || plates === problem.groups;
    submit(groupsReady && Number(entry) === total, !groupsReady ? `Kijk nog eens: de bestelling vraagt ${problem.groups} bordjes.` : 'Bijna! Tel rustig verder en probeer opnieuw. 💖');
  }

  function next() {
    if (step + 1 === ROUND_LENGTH) {
      setView('finished');
    } else {
      setStep((current) => current + 1);
      question(table, true);
    }
  }

  return <main className="app-shell kitchen-shell">
    <header className="topbar"><button className="back-button" onClick={view === 'menu' ? onHome : () => setView('menu')}>← {view === 'menu' ? 'Kasteel' : 'Keuken'}</button><div className="brand-mini">🧁 Kasteelkeuken</div><div className="xp-pill">🌟 {progress.kitchen.correct} goed</div></header>
    {storageError && <p className="storage-warning" role="alert">{storageError}</p>}
    {view === 'menu' && <section className="kitchen-menu">
      <div className="kitchen-hero"><p className="eyebrow">WELKOM IN DE KASTEELKEUKEN</p><h1>Bak mee met de tafels!</h1><p>Ontdek keersommen, oefen op jouw manier en verdien versieringen voor je taart en cupcake.</p><span aria-hidden="true">🎂 🧁 🍓</span></div>
      <button className="secondary-button kitchen-lesson-button" onClick={() => setView('lesson')}>📖 Eerst ontdekken: wat is een keersom?</button>
      <h2>Kies een tafel</h2><p>Begin gerust bij de tafel van 1. Je mag altijd een andere kiezen.</p>
      <div className="kitchen-tables" role="group" aria-label="Kies een tafel">{Array.from({ length: 10 }, (_, index) => <button key={index} aria-pressed={table === index + 1} onClick={() => setTable(index + 1)}>{index + 1}</button>)}</div>
      <h2>Kies een bakspel</h2><p>Elk spel heeft {ROUND_LENGTH} opdrachten. Neem rustig de tijd!</p>
      <div className="kitchen-options">
        <button onClick={() => start('bakplaat')}><span>🧁</span><strong>De bakplaat</strong><small>Maak gelijke groepjes voor de bestelling</small></button>
        <button onClick={() => start('sprongen')}><span>🐸</span><strong>Het springrecept</strong><small>Spring steeds evenveel verder</small></button>
        <button onClick={() => start('bestelling')}><span>👩‍🍳</span><strong>De bakbestelling</strong><small>Los de bestelling zelf op, zonder plaatjes</small></button>
      </div>
      <div className="kitchen-reward"><div><strong>🎁 {nextItem ? `Volgende versiering: ${nextItem.name}` : 'Alle versieringen verdiend!'}</strong><p>{nextItem ? `Nog ${nextItem.needed - progress.kitchen.correct} ${nextItem.needed - progress.kitchen.correct === 1 ? 'som' : 'sommen'} goed voor ${nextItem.icon}` : 'Blijf oefenen en maak iets moois!'}</p></div><button className="primary-button" onClick={() => setView('decorate')}>Versieren 🎂</button></div>
    </section>}
    {view === 'lesson' && <section className="kitchen-lesson">
      <p className="eyebrow">EEN KLEINE BAKLES</p><h1>Wat betekent ×?</h1>
      <p>Een keersom gaat over <strong>gelijke groepjes</strong>. Stel: we hebben 3 bordjes met op elk bordje 2 blokjes.</p>
      <Blocks groups={3} perGroup={2} />
      <p>Dat zijn <strong>3 groepjes van 2</strong>. Je kunt ze bij elkaar optellen: <strong>2 + 2 + 2 = 6</strong>.</p>
      <p>Een kortere manier is <strong>3 × 2 = 6</strong>. Je zegt: drie keer twee is zes.</p>
      <p>Het eerste getal vertelt hoeveel groepjes. Het tweede getal vertelt hoeveel er in elk groepje zitten.</p>
      <button className="primary-button" onClick={() => setView('menu')}>Ik ga oefenen! →</button>
    </section>}
    {view === 'practice' && <section className="kitchen-practice">
      <p className="eyebrow">TAFEL VAN {problem.perGroup} · OPDRACHT {step + 1} VAN {ROUND_LENGTH}</p>
      <div className="kitchen-round" aria-label={`${step + Number(correct)} van ${ROUND_LENGTH} opdrachten klaar`}>{Array.from({ length: ROUND_LENGTH }, (_, index) => <span className={index < step + Number(correct) ? 'done' : ''} key={index} aria-hidden="true">★</span>)}</div>
      <h1>{practice === 'bakplaat' ? 'Maak de bakplaat klaar!' : practice === 'sprongen' ? 'Spring mee met de bakker!' : 'Een bestelling voor jou!'}</h1>
      <p>{practice === 'bakplaat' ? `Zet ${problem.groups} ${problem.groups === 1 ? 'bordje' : 'bordjes'} op de bakplaat. Op elk bordje liggen ${problem.perGroup} blokjes.` : practice === 'sprongen' ? `Spring ${problem.groups} keer ${problem.perGroup} verder. Waar kom je uit?` : `Er zijn ${problem.groups} ${problem.groups === 1 ? 'doos' : 'dozen'} met in elke doos ${problem.perGroup} cupcakes. Hoeveel cupcakes zijn er samen?`}</p>
      <div className="kitchen-equation">{problem.groups} × {problem.perGroup} = {correct ? total : '?'}</div>
      {practice === 'bakplaat' && <div className="kitchen-bakplaat"><div className="kitchen-plates">{plates === 0 ? <p>De bakplaat is nog leeg.</p> : Array.from({ length: plates }, (_, index) => <div className="kitchen-plate" key={index}><strong>Bordje {index + 1}</strong><div className="plate-blocks" aria-label={`${problem.perGroup} blokjes`}>{Array.from({ length: problem.perGroup }, (_, block) => <span className="kitchen-block" key={block} aria-hidden="true" />)}</div></div>)}</div><div className="plate-controls"><button className="secondary-button" disabled={correct || plates === 0} onClick={() => setPlates((current) => current - 1)}>− Bordje terug</button><span>{plates} {plates === 1 ? 'bordje' : 'bordjes'}</span><button className="secondary-button" disabled={correct || plates === 10} onClick={() => setPlates((current) => current + 1)}>+ Bordje erbij</button></div><p>Tel alle blokjes op jouw bakplaat. Hoeveel zijn het samen?</p></div>}
      {practice === 'sprongen' && <div className="kitchen-jumps"><p>🐸 Je staat op <strong>{jumps * problem.perGroup}</strong>. {jumps} van {problem.groups} sprongen gemaakt.</p><div className="jump-path" aria-label="Je sprongen">{Array.from({ length: jumps + 1 }, (_, index) => <span key={index}>{index * problem.perGroup}</span>)}</div>{!correct && <><p>Kies waar je terechtkomt na nog een sprong van {problem.perGroup}.</p><div className="jump-choices">{kitchenJumpChoices(jumps * problem.perGroup, problem.perGroup).map((value) => <button key={value} onClick={() => jump(value)}>{value}</button>)}</div></>}</div>}
      {hint && <Blocks groups={problem.groups} perGroup={problem.perGroup} />}
      {hint && <p className="kitchen-hint">Tel steeds {problem.perGroup} erbij: {Array.from({ length: problem.groups }, () => problem.perGroup).join(' + ')}.</p>}
      {practice !== 'sprongen' && <div className="kitchen-answer"><label htmlFor="kitchen-answer">Hoeveel {practice === 'bakplaat' ? 'blokjes' : 'cupcakes'} samen?</label><input id="kitchen-answer" type="number" inputMode="numeric" min="0" max="100" value={entry} disabled={correct} onChange={(event) => setEntry(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') checkAnswer(); }} />
        {!correct && <button className="primary-button" disabled={!entry} onClick={checkAnswer}>Controleer ✨</button>}
      </div>}
      {feedback && <p className={`kitchen-feedback ${correct ? 'feedback-good' : 'feedback-try'}`} role="status">{feedback}</p>}
      {!correct && !hint && <button className="hint-button" onClick={() => setHint(true)}>💡 Laat me helpen</button>}
      {correct && <button className="primary-button" onClick={next}>{step + 1 === ROUND_LENGTH ? 'Bekijk je bakfeest 🎉' : 'Volgende bestelling →'}</button>}
    </section>}
    {view === 'finished' && <section className="kitchen-finished"><div aria-hidden="true">🧁 🌟 🎂</div><h1>Bakfeest geslaagd!</h1><p>Je hebt {ROUND_LENGTH} opdrachten van de tafel van {table} gemaakt. Wat knap!</p><p>{nextItem ? `Nog ${nextItem.needed - progress.kitchen.correct} ${nextItem.needed - progress.kitchen.correct === 1 ? 'som' : 'sommen'} goed voor ${nextItem.icon} ${nextItem.name}.` : 'Je hebt alle versieringen verdiend!'}</p><div className="button-row"><button className="primary-button" onClick={() => start(practice)}>Nog een bakspel →</button><button className="secondary-button" onClick={() => setView('decorate')}>Versieren 🎂</button><button className="secondary-button" onClick={() => setView('menu')}>Ander spel kiezen</button></div></section>}
    {view === 'decorate' && <section className="kitchen-decorate">
      <p className="eyebrow">HET KONINKLIJKE BAKATELIER</p><h1>Versier jouw lekkers!</h1><p>Elke 2 goede keukensommen verdien je een versiering. Je mag ze zo vaak gebruiken als je wilt.</p>
      <div className="bake-picker" role="group" aria-label="Kies wat je wilt versieren"><button aria-pressed={bake === 'cake'} onClick={() => setBake('cake')}>🎂 Taart</button><button aria-pressed={bake === 'cupcake'} onClick={() => setBake('cupcake')}>🧁 Cupcake</button></div>
      <div className="kitchen-decorate-layout"><BakingArt bake={bake} design={progress.kitchen.designs[bake]} /><div>{SLOTS.map((slot) => <div className="kitchen-slot" key={slot.id}><h2>{slot.title}</h2><div className="kitchen-items">{KITCHEN_ITEMS.filter((item) => item.slot === slot.id).map((item) => {
        const unlocked = progress.kitchen.correct >= item.needed;
        return <button key={item.id} disabled={!unlocked} aria-pressed={progress.kitchen.designs[bake][slot.id] === item.id} onClick={() => setProgress((current) => ({ ...current, kitchen: decorate(current.kitchen, bake, item.id) }))}><span>{unlocked ? item.icon : '🔒'}</span><strong>{item.name}</strong><small>{unlocked ? 'Verdiend' : `Na ${item.needed} goede sommen`}</small></button>;
      })}</div></div>)}</div></div>
      <button className="secondary-button" onClick={() => setView('menu')}>Verder oefenen →</button>
    </section>}
  </main>;
}
