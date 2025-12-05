import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { RefreshCw, Share2, Twitter, Globe } from 'lucide-react';

// Oyun Ayarları
const INITIAL_TIME = 15;
const TARGET_EMOJIS = ['🚀', '🌌', '✨', '🪐'];
const NON_TARGET_EMOJIS = [
  '❌','💣','💩','🥚','🤡','🐳','🍕','🦄','💀','👽','🧠','🦭','🌵','🌶️','👾','🐞','🔑','🧭'
];

const getCurrentGridSize = (level) => {
  if (level >= 10) return 6;
  if (level >= 5) return 5;
  return 4;
};

// Metin içeriği (TR & ENG)
const DICTIONARY = {
  TR: {
    title: "Emoji Kombinasyonu",
    subtitle: "Hedef Emojileri hızlıca yakala!",
    start: "Başla",
    time: "Süre",
    score: "Skor",
    level: "Seviye",
    gameOverTitle: "Oyun Bitti!",
    finalScore: "Final Skoru",
    highScore: "En Yüksek Skor",
    tryAgain: "Tekrar Dene",
    shareFC: "Farcaster'da Paylaş",
    shareX: "X'te Paylaş",
    target: "Hedef",
    combo: "KOMBİNASYON",
    tapToStart: "Başlamak için tıkla!",
    gameInstruction: "Hedef emojileri bulup tıklayın. Ne kadar hızlı tamamlarsanız puanınız o kadar artar.",
    notificationCopy: "Skorunuz kopyalandı! Paylaşmaya hazır.",
    wrongClick: "YANLIŞ! -2 sn",
    comboText: (count) => `${count}x HARİKA KOMBİNASYON!`,
  },
  ENG: {
    title: "Emoji Clicker Combo",
    subtitle: "Catch the Target Emojis quickly!",
    start: "Start Game",
    time: "Time",
    score: "Score",
    level: "Level",
    gameOverTitle: "Game Over!",
    finalScore: "Final Score",
    highScore: "High Score",
    tryAgain: "Try Again",
    shareFC: "Share on Farcaster",
    shareX: "Share on X",
    target: "Target",
    combo: "COMBO",
    tapToStart: "Tap to start!",
    gameInstruction: "Find and tap the target emojis. The faster you complete, the higher your score.",
    notificationCopy: "Score copied! Ready to share.",
    wrongClick: "WRONG! -2s Penalty",
    comboText: (count) => `${count}x AWESOME COMBO!`,
  }
};

// localStorage helper
const storage = {
  get: (key) => {
    try { return localStorage.getItem(key); }
    catch { return null; }
  },
  set: (key, value) => {
    try { localStorage.setItem(key, value); }
    catch {}
  }
};

export default function App() {
  const [lang, setLang] = useState('TR');
  const T = useMemo(() => DICTIONARY[lang], [lang]);

  const [gameState, setGameState] = useState('MENU');
  const [time, setTime] = useState(INITIAL_TIME);
  const [score, setScore] = useState(0);
  const [level, setLevel] = useState(1);
  const [highScore, setHighScore] = useState(0);
  const [board, setBoard] = useState([]);
  const [comboCount, setComboCount] = useState(0);
  const [notification, setNotification] = useState('');

  const timerRef = useRef(null);
  const comboTimerRef = useRef(null);
  const startTimeRef = useRef(0);

  const currentGridSize = useMemo(() => getCurrentGridSize(level), [level]);
  // Tahtayı rastgele doldur
  const initializeBoard = useCallback(() => {
    let newBoard = [];
    const boardSize = currentGridSize * currentGridSize;

    const targetPositions = [];
    while (targetPositions.length < TARGET_EMOJIS.length) {
      const pos = Math.floor(Math.random() * boardSize);
      if (!targetPositions.includes(pos)) targetPositions.push(pos);
    }

    for (let i = 0; i < boardSize; i++) {
      if (targetPositions.includes(i)) {
        newBoard.push({
          id: i,
          emoji: TARGET_EMOJIS[targetPositions.indexOf(i)],
          isTarget: true,
          isClicked: false
        });
      } else {
        const randomEmoji =
          NON_TARGET_EMOJIS[Math.floor(Math.random() * NON_TARGET_EMOJIS.length)];
        newBoard.push({
          id: i,
          emoji: randomEmoji,
          isTarget: false,
          isClicked: false
        });
      }
    }

    setBoard(newBoard);
  }, [currentGridSize]);


  // Oyunu başlat
  const startGame = () => {
    const storedHigh = storage.get("emojiClickerHighScore");
    if (storedHigh) setHighScore(parseInt(storedHigh, 10));

    setScore(0);
    setLevel(1);
    setTime(INITIAL_TIME);
    setComboCount(0);
    initializeBoard();
    setGameState("PLAYING");
    startTimeRef.current = Date.now();
  };


  // Oyun bitti
  const gameOver = useCallback(() => {
    setGameState("GAME_OVER");
    clearInterval(timerRef.current);
    clearTimeout(comboTimerRef.current);

    if (score > highScore) {
      setHighScore(score);
      storage.set("emojiClickerHighScore", score.toString());
    }
  }, [score, highScore]);


  // Timer sistemi
  useEffect(() => {
    if (gameState === "PLAYING") {
      timerRef.current = setInterval(() => {
        setTime((prev) => {
          if (prev <= 1) {
            clearInterval(timerRef.current);
            gameOver();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timerRef.current);
  }, [gameState, gameOver]);


  useEffect(() => {
    if (gameState === "PLAYING") initializeBoard();
  }, [level, gameState, initializeBoard]);


  // Combo sıfırlayıcı
  const resetComboTimer = () => {
    clearTimeout(comboTimerRef.current);
    comboTimerRef.current = setTimeout(() => {
      setComboCount(0);
    }, 1500);
  };


  // Hücreye tıklama
  const handleCellClick = (cell) => {
    if (gameState !== "PLAYING" || cell.isClicked) return;

    if (cell.isTarget) {
      const newBoard = board.map((c) =>
        c.id === cell.id ? { ...c, isClicked: true } : c
      );
      setBoard(newBoard);

      const remaining = newBoard.filter((c) => c.isTarget && !c.isClicked).length;

      if (remaining === 0) {
        const timeElapsed = (Date.now() - startTimeRef.current) / 1000;
        const baseScore = 1000;
        const bonus = Math.max(0, 500 - Math.floor(timeElapsed * 50));
        const comboBonus = comboCount * 100;
        const roundScore = baseScore + bonus + comboBonus;

        setScore((p) => p + roundScore);
        setLevel((p) => p + 1);
        setComboCount((p) => p + 1);
        resetComboTimer();

        setTime((p) => Math.min(INITIAL_TIME, p + 3));
        startTimeRef.current = Date.now();
      }
    } else {
      setTime((p) => Math.max(0, p - 2));
      setComboCount(0);
      setNotification(T.wrongClick);
      setTimeout(() => setNotification(""), 800);
    }
  };
  // Paylaşım Sistemi
  const handleShare = (platform) => {
    const shareText = `I scored ${score} in ${T.title} Level ${level - 1}! 
My High Score is ${highScore}. 
Can you beat it? #FarcasterGame`;

    if (platform === "COPY") {
      const ta = document.createElement("textarea");
      ta.value = shareText;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      setNotification(T.notificationCopy);
      setTimeout(() => setNotification(""), 2500);
      return;
    }

    let url = "";
    if (platform === "X") {
      url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
        shareText
      )}`;
    } else if (platform === "FC") {
      url = `https://warpcast.com/~/compose?text=${encodeURIComponent(
        shareText
      )}`;
    }

    if (url) window.open(url, "_blank");
  };


  const toggleLang = () => {
    setLang((prev) => (prev === "TR" ? "ENG" : "TR"));
  };


  // Oyun alanı
  const GameBoard = () => (
    <div
      className="grid gap-2 w-full aspect-square p-4 bg-slate-800/70 backdrop-blur-sm rounded-xl shadow-inner border border-slate-700"
      style={{
        gridTemplateColumns: `repeat(${currentGridSize}, 1fr)`,
        gridTemplateRows: `repeat(${currentGridSize}, 1fr)`
      }}
    >
      {board.map((cell) => (
        <div
          key={cell.id}
          onClick={() => handleCellClick(cell)}
          className={`flex items-center justify-center cursor-pointer rounded-lg transition-all duration-100 
            ${
              currentGridSize === 4
                ? "text-4xl"
                : currentGridSize === 5
                ? "text-3xl"
                : "text-2xl"
            }
            ${cell.isClicked ? "bg-green-600/50 shadow-inner" : "bg-slate-700/50 hover:bg-slate-600/70"}
            ${cell.isTarget ? "shadow-lg shadow-purple-500/50" : ""}`}
        >
          {cell.emoji}
        </div>
      ))}
    </div>
  );


  const StatusPanel = () => (
    <div className="flex justify-between items-center w-full bg-slate-800/80 p-3 rounded-xl border border-slate-700 shadow-md">
      <div className="text-center">
        <div className="text-xs text-slate-400">{T.level}</div>
        <div className="text-xl font-bold text-cyan-400">{level}</div>
      </div>

      <div className="text-center">
        <div className="text-xs text-slate-400">{T.score}</div>
        <div className="text-xl font-bold text-white">{score}</div>
      </div>

      <div className="text-center">
        <div className="text-xs text-slate-400">{T.time}</div>
        <div
          className={`text-xl font-bold ${
            time <= 5 ? "text-red-500 animate-pulse" : "text-yellow-400"
          }`}
        >
          {time}s
        </div>
      </div>
    </div>
  );
  return (
    <div className="min-h-screen bg-slate-900 text-white font-sans flex flex-col items-center p-4 relative overflow-hidden">

      {/* Arka plan efektleri */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-64 h-64 bg-purple-600/20 rounded-full blur-3xl animate-pulse opacity-50"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-72 h-72 bg-blue-600/20 rounded-full blur-3xl animate-pulse delay-1000 opacity-50"></div>
      </div>

      <div className="max-w-md w-full z-10 flex flex-col items-center gap-4">

        {/* Header + Dil butonu */}
        <div className="w-full flex justify-between items-start pt-4">
          <div className="space-y-1">
            <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-pink-400 tracking-tight">
              {T.title}
            </h1>
            <p className="text-slate-400 text-sm">{T.subtitle}</p>
          </div>

          <button
            onClick={toggleLang}
            className="flex items-center gap-1 bg-slate-700/50 hover:bg-slate-600 px-3 py-1 rounded-full text-sm font-medium border border-slate-600"
          >
            <Globe className="w-4 h-4" />
            {lang}
          </button>
        </div>

        {/* Hedef Emojiler */}
        <div className="w-full bg-slate-800/80 p-3 rounded-xl border border-slate-700 shadow-md">
          <h3 className="text-sm font-bold text-slate-300 mb-2">{T.target}</h3>
          <div className="flex gap-4 justify-center">
            {TARGET_EMOJIS.map((emoji, i) => (
              <span key={i} className="text-3xl p-1 rounded-md bg-slate-700/50">
                {emoji}
              </span>
            ))}
          </div>
        </div>

        {/* Oyun Alanı */}
        {gameState === "PLAYING" && (
          <>
            <StatusPanel />

            {comboCount > 0 && (
              <div className="w-full text-center py-2 bg-yellow-500/10 border border-yellow-500/50 rounded-lg animate-pulse">
                <span className="text-yellow-300 font-black text-xl tracking-wider">
                  {T.comboText(comboCount)}
                </span>
              </div>
            )}

            <GameBoard />

            <p className="text-slate-500 text-sm mt-2 text-center">
              {T.gameInstruction}
            </p>
          </>
        )}

        {/* Menü & Game Over Ekranı */}
        {(gameState === "MENU" || gameState === "GAME_OVER") && (
          <div className="w-full aspect-square flex flex-col items-center justify-center bg-slate-800/90 rounded-xl shadow-2xl border border-slate-700 p-6 text-center">

            {gameState === "GAME_OVER" ? (
              <>
                <h2 className="text-4xl font-extrabold text-pink-400 mb-2">{T.gameOverTitle}</h2>
                <p className="text-slate-300 text-lg">{T.finalScore}:</p>

                <div className="text-7xl font-black text-transparent bg-clip-text bg-gradient-to-r from-pink-400 to-red-500 mb-4 animate-bounce">
                  {score}
                </div>

                <p className="text-slate-400 mb-6">
                  {T.highScore}: {highScore}
                </p>

                <div className="flex flex-col gap-3 w-full max-w-xs">
                  <button
                    onClick={startGame}
                    className="w-full py-3 bg-slate-700 hover:bg-slate-600 rounded-xl font-bold flex items-center justify-center gap-2"
                  >
                    <RefreshCw className="w-5 h-5" />
                    {T.tryAgain}
                  </button>

                  <div className="flex gap-3 w-full">
                    <button
                      onClick={() => handleShare("FC")}
                      className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-500 rounded-xl font-bold flex items-center justify-center gap-2"
                    >
                      <Share2 className="w-5 h-5" />
                      {T.shareFC}
                    </button>

                    <button
                      onClick={() => handleShare("X")}
                      className="flex-1 py-3 bg-white text-black hover:bg-gray-200 rounded-xl font-bold flex items-center justify-center gap-2"
                    >
                      <Twitter className="w-5 h-5" />
                      {T.shareX}
                    </button>
                  </div>

                  <button
                    onClick={() => handleShare("COPY")}
                    className="w-full py-3 bg-slate-600 hover:bg-slate-500 rounded-xl font-bold flex items-center justify-center gap-2 text-sm"
                  >
                    <Share2 className="w-4 h-4" />
                    {T.notificationCopy} (Kopyala)
                  </button>
                </div>
              </>
            ) : (
              <>
                <h2 className="text-2xl text-slate-300 mb-4">{T.tapToStart}</h2>
                <p className="text-slate-500 mb-8 max-w-xs">{T.gameInstruction}</p>

                <button
                  onClick={startGame}
                  className="px-8 py-4 bg-gradient-to-r from-cyan-500 to-blue-600 rounded-full text-xl font-bold shadow-lg hover:scale-105 flex items-center justify-center gap-2"
                >
                  <RefreshCw className="w-
