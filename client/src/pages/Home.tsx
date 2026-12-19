import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock3,
  Gift,
  Heart,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import BrandMark from "@/components/BrandMark";
import ProductResultPage from "@/components/ProductResultPage";
import { recommendProduct, type ProductId } from "@/lib/recommendation";
import { giftCatalog, isGiftProductSaleReady } from "@shared/catalog";
import { productReferences } from "@shared/product-references";

const questions: {
  title: string;
  subtitle: string;
  answers: { label: string; product: ProductId }[];
}[] = [
  {
    title: "O que mais combina com o tempo livre dessa pessoa?",
    subtitle: "Pense no que deixa essa pessoa animada.",
    answers: [
      { label: "Inventar, brincar e explorar coisas novas", product: "toy" },
      { label: "Jogar e se divertir com outras pessoas", product: "boardgame" },
      { label: "Ouvir música, podcasts ou vídeos", product: "headphones" },
      { label: "Cozinhar e experimentar receitas", product: "cookware" },
    ],
  },
  {
    title: "O que essa pessoa usaria com mais frequência?",
    subtitle: "O tipo de coisa que entra mesmo na rotina.",
    answers: [
      { label: "Um detalhe para expressar seu estilo", product: "accessories" },
      { label: "Um aparelho para conversar e ficar conectada", product: "phone" },
      { label: "Um relógio inteligente para acompanhar o dia", product: "smartwatch" },
      { label: "Uma caixa para organizar ferramentas e consertos", product: "toolkit" },
    ],
  },
  {
    title: "Qual programa combina mais com essa pessoa?",
    subtitle: "Imagine um sábado perfeito para essa pessoa.",
    answers: [
      { label: "Uma tarde de brincadeiras e criatividade", product: "toy" },
      { label: "Uma partida animada com amigos ou família", product: "boardgame" },
      { label: "Uma playlist e um tempo só para si", product: "headphones" },
      { label: "Preparar um jantar para reunir todo mundo", product: "knives" },
    ],
  },
  {
    title: "O que costuma chamar a atenção dessa pessoa?",
    subtitle: "Escolha o detalhe que mais representa essa pessoa.",
    answers: [
      { label: "Novidades de tecnologia e celulares", product: "phone" },
      { label: "Acessórios que dão personalidade ao visual", product: "accessories" },
      { label: "Relógios, funções e praticidade", product: "smartwatch" },
      { label: "Projetos para montar, reparar ou melhorar", product: "toolkit" },
    ],
  },
  {
    title: "Qual surpresa deixaria essa pessoa mais feliz?",
    subtitle: "Aquela reação de ‘você me conhece mesmo!’",
    answers: [
      { label: "Um brinquedo diferente ou cheio de imaginação", product: "toy" },
      { label: "Um jogo novo para animar as reuniões", product: "boardgame" },
      { label: "Um acessório bonito e com personalidade", product: "accessories" },
      { label: "Um conjunto especial para a cozinha", product: "cookware" },
    ],
  },
  {
    title: "Em uma viagem, o que seria mais útil?",
    subtitle: "Escolha o companheiro de viagem ideal.",
    answers: [
      { label: "O celular para fotos, mapas e mensagens", product: "phone" },
      { label: "Um fone para curtir músicas e podcasts", product: "headphones" },
      { label: "Um smartwatch para consultar as horas rapidinho", product: "smartwatch" },
      { label: "Um jogo compacto para passar o tempo junto", product: "boardgame" },
    ],
  },
  {
    title: "Que hobby essa pessoa gostaria de explorar mais?",
    subtitle: "O presente pode ser o empurrãozinho perfeito.",
    answers: [
      { label: "Brincar, criar e inventar histórias", product: "toy" },
      { label: "Fazer pequenos reparos e projetos manuais", product: "toolkit" },
      { label: "Descobrir novas receitas na cozinha", product: "knives" },
      { label: "Montar looks com detalhes diferentes", product: "accessories" },
    ],
  },
  {
    title: "O que essa pessoa valoriza mais em um presente?",
    subtitle: "Não tem resposta errada — é sobre o jeito dessa pessoa.",
    answers: [
      { label: "Tecnologia útil para a rotina", product: "smartwatch" },
      { label: "Um presente para usar e compartilhar à mesa", product: "cookware" },
      { label: "Música e conforto em qualquer lugar", product: "headphones" },
      { label: "Diversão para juntar as pessoas", product: "boardgame" },
    ],
  },
  {
    title: "Que frase você mais ouviria dessa pessoa?",
    subtitle: "A resposta que parece ter sido dita ontem.",
    answers: [
      { label: "‘Olha essa novidade que eu encontrei!’", product: "phone" },
      { label: "‘Eu consigo consertar isso.’", product: "toolkit" },
      { label: "‘Vou preparar uma coisa gostosa pra gente.’", product: "knives" },
      { label: "‘Adoro uma surpresa divertida!’", product: "toy" },
    ],
  },
  {
    title: "Para fechar: qual palavra descreve melhor essa pessoa?",
    subtitle: "Siga sua intuição — você conhece essa pessoa melhor.",
    answers: [
      { label: "Criativa e cheia de energia", product: "toy" },
      { label: "Estilosa e autêntica", product: "accessories" },
      { label: "Sociável e competitiva na medida", product: "boardgame" },
      { label: "Prática e ligada em tecnologia", product: "smartwatch" },
      { label: "Apaixonada por música", product: "headphones" },
      { label: "Conectada com o mundo", product: "phone" },
      { label: "Mão na massa", product: "toolkit" },
      { label: "Dona de uma cozinha criativa", product: "knives" },
      { label: "Gosta de receber e compartilhar à mesa", product: "cookware" },
    ],
  },
];

const resultCopy: Record<ProductId, string> = {
  toy: "brinquedo",
  accessories: "acessório",
  boardgame: "jogo de tabuleiro",
  phone: "celular",
  headphones: "fone de ouvido",
  smartwatch: "smartwatch",
  toolkit: "kit de ferramentas",
  knives: "kit de facas",
  cookware: "kit de panelas",
};

const featuredGifts: { id: ProductId; title: string; image: string }[] = [
  { id: "boardgame", title: "Jogos", image: "/images/gift-references/board-game-new.webp" },
  { id: "phone", title: "Tecnologia", image: "/images/gift-references/smartphone.webp" },
  { id: "headphones", title: "Som", image: "/images/gift-references/headphones-new.webp" },
  { id: "cookware", title: "Casa", image: "/images/gift-references/cookware-new.webp" },
];

export default function Home() {
  const [screen, setScreen] = useState<"intro" | "quiz" | "result">("intro");
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<ProductId[]>([]);
  const [resultId, setResultId] = useState<ProductId | null>(null);
  const [activeGift, setActiveGift] = useState<ProductId>("boardgame");

  const startQuiz = () => {
    setCurrent(0);
    setAnswers([]);
    setResultId(null);
    setScreen("quiz");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const chooseAnswer = (productId: ProductId) => {
    const nextAnswers = [...answers.slice(0, current), productId];
    setAnswers(nextAnswers);
    if (current === questions.length - 1) {
      setResultId(recommendProduct(nextAnswers));
      setScreen("result");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      setCurrent(current + 1);
    }
  };

  const backQuestion = () => {
    if (current === 0) {
      setScreen("intro");
      return;
    }
    setCurrent(current - 1);
    setAnswers(answers.slice(0, -1));
  };

  const restart = () => {
    setCurrent(0);
    setAnswers([]);
    setResultId(null);
    setScreen("intro");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const resultName = resultId ? resultCopy[resultId] : "";
  const activeGiftData = featuredGifts.find(gift => gift.id === activeGift) ?? featuredGifts[0];

  if (screen === "result" && resultId) {
    const catalogEntry = giftCatalog.find(product => product.id === resultId);
    const reference = productReferences[resultId];
    if (catalogEntry && (reference || isGiftProductSaleReady(catalogEntry))) {
      return (
        <ProductResultPage
          product={{ ...catalogEntry, icon: Gift, reference }}
          onRestart={restart}
        />
      );
    }
  }

  return (
    <main className="site-shell quiz-flow-shell">
      <div className="announcement">
        <Sparkles size={14} strokeWidth={1.8} />
        <span>PRESENTES PENSADOS PARA QUEM IMPORTA</span>
        <Sparkles size={14} strokeWidth={1.8} />
      </div>

      <header className="site-header quiz-flow-header">
        <a className="brand" href="#inicio" onClick={event => { event.preventDefault(); restart(); }} aria-label="Presente Certo — início">
          <BrandMark />
          <span className="brand-name">presente<span>certo</span><small>ESCOLHIDO COM CARINHO</small></span>
        </a>
        {screen === "quiz" && <span className="flow-step-label">QUIZ DO PRESENTE CERTO</span>}
        {screen === "result" && <button className="result-back-link" onClick={restart}><RotateCcw size={15} /> Recomeçar</button>}
      </header>

      {screen === "intro" && (
        <section className="flow-intro" id="inicio">
          <div className="flow-intro-copy">
            <div className="eyebrow flow-intro-eyebrow"><span className="eyebrow-line" /> PRESENTE CERTO · QUIZ PERSONALIZADO</div>
            <h1>Mais intenção. <em>Menos chute.</em></h1>
            <p>Responda 10 perguntas sobre alguém especial. No final, você recebe uma sugestão pensada para combinar com essa pessoa.</p>
            <div className="flow-intro-actions">
              <button className="primary-button" onClick={startQuiz}>Iniciar quiz <ArrowRight size={18} /></button>
              <span className="time-note"><Clock3 size={15} /> Cerca de 2 minutos</span>
            </div>
            <div className="flow-intro-note"><Heart size={15} fill="currentColor" /> Uma escolha mais pessoal, resposta por resposta.</div>
          </div>
          <div className="gift-editorial" aria-label="Seleção de categorias de presentes">
            <div className="gift-editorial-photo" key={activeGiftData.id}>
              <img src={activeGiftData.image} alt={activeGiftData.title} />
              <span className="editorial-photo-caption">IDEIAS PARA PRESENTEAR <i>·</i> {activeGiftData.title.toUpperCase()}</span>
            </div>
            <div className="gift-editorial-side">
              <p className="editorial-index">01 <span>/</span> 09 CATEGORIAS</p>
              <p className="editorial-aside">Uma boa escolha começa por conhecer quem vai receber.</p>
              <div className="editorial-thumbnails" aria-label="Escolher uma categoria para visualizar">
                {featuredGifts.map((gift, index) => (
                  <button
                    type="button"
                    key={gift.id}
                    className={`editorial-thumb${activeGift === gift.id ? " is-active" : ""}`}
                    onClick={() => setActiveGift(gift.id)}
                    aria-label={`Ver ${gift.title}`}
                    aria-pressed={activeGift === gift.id}
                  >
                    <img src={gift.image} alt="" />
                    <span>{String(index + 1).padStart(2, "0")}</span>
                  </button>
                ))}
              </div>
              <span className="editorial-thumb-label">UMA PRÉVIA DAS CATEGORIAS</span>
            </div>
          </div>
          <div className="flow-intro-footer"><span><Check size={16} /> Fácil de responder</span><span><Sparkles size={16} /> Feito para quem você ama</span><span><Heart size={16} /> Um resultado personalizado</span></div>
        </section>
      )}

      {screen === "quiz" && (
        <section className="quiz-section flow-quiz-screen" id="quiz">
          <div className="quiz-card">
            <div className="quiz-topline">
              <span className="quiz-label"><span className="quiz-dot" /> PERGUNTA {String(current + 1).padStart(2, "0")}</span>
              <span className="question-counter">{String(current + 1).padStart(2, "0")} <span>/ 10</span></span>
            </div>
            <div className="progress-track" role="progressbar" aria-label="Progresso do quiz" aria-valuenow={current + 1} aria-valuemin={1} aria-valuemax={10}>
              <div className="progress-fill" style={{ width: `${((current + 1) / questions.length) * 100}%` }} />
            </div>
            <div className="quiz-content" key={current}>
              <p className="question-kicker">PERGUNTA {String(current + 1).padStart(2, "0")} DE 10</p>
              <h1>{questions[current].title}</h1>
              <p className="question-subtitle">{questions[current].subtitle}</p>
              <div className="answer-grid">
                {questions[current].answers.map((answer, index) => (
                  <button className="answer-option" key={`${current}-${answer.product}-${answer.label}`} onClick={() => chooseAnswer(answer.product)}>
                    <span className="answer-index">{String.fromCharCode(65 + index)}</span>
                    <span className="answer-text">{answer.label}</span>
                    <span className="answer-arrow"><ArrowRight size={17} /></span>
                  </button>
                ))}
              </div>
            </div>
            <div className="quiz-footer">
              <button className="back-button" onClick={backQuestion}><ArrowLeft size={15} /> {current === 0 ? "Voltar ao início" : "Voltar"}</button>
              <span><Sparkles size={14} /> Responda pensando em quem você quer presentear</span>
              <button className="restart-link" onClick={restart}><RotateCcw size={14} /> Recomeçar</button>
            </div>
          </div>
        </section>
      )}

      {screen === "result" && resultId && (
        <section className="flow-result-screen" aria-live="polite">
          <div className="flow-result-card">
            <span className="flow-result-icon"><Gift size={30} strokeWidth={1.6} /></span>
            <p className="result-eyebrow">RESULTADO DO SEU QUIZ</p>
            <h1>O presente que combina é <em>{resultName.toLowerCase()}.</em></h1>
            <p className="flow-result-description">Pelas suas respostas, essa é a categoria que mais combina com o jeito e os interesses dessa pessoa.</p>
            <div className="flow-result-summary"><Check size={17} /> Recomendação baseada nas suas 10 respostas</div>
            <button className="primary-button flow-result-button" onClick={restart}>Fazer o quiz novamente <RotateCcw size={16} /></button>
          </div>
        </section>
      )}

      <footer className="site-footer flow-footer">
        <a className="footer-brand" href="#inicio" onClick={event => { event.preventDefault(); restart(); }}>
          <BrandMark size="small" /><span>presente<span>certo</span></span>
        </a>
        <p>Escolher um presente também é uma forma de dizer: eu conheço você.</p>
        <span className="footer-copy">© 2026 Presente Certo</span>
      </footer>
    </main>
  );
}
