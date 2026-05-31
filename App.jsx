import React, { useState, useEffect, useRef } from 'react';
import hamsterImage from './assets/hamster_combat.png';

const HamsterKombat = () => {
  const [coins, setCoins] = useState(() => {
    const saved = localStorage.getItem('coins');
    return saved ? Number(saved) : 507981;
  });
  const [level, setLevel] = useState(1);
  const [tapPower, setTapPower] = useState(12);
  const [autoClicker, setAutoClicker] = useState(0);
  const [totalTaps, setTotalTaps] = useState(0);
  const [clicks, setClicks] = useState([]);
  const [pressed, setPressed] = useState(false);
  const [energy, setEnergy] = useState(6500);
  const [maxEnergy, setMaxEnergy] = useState(6500);
  const [combo, setCombo] = useState(0);
  const [activeTab, setActiveTab] = useState('game');
  const [timeLeft, setTimeLeft] = useState({ hours: 2, minutes: 34, seconds: 50 });
  const [showNotification, setShowNotification] = useState(null);
  const canvasRef = useRef(null);
  const comboTimeoutRef = useRef(null);

  useEffect(() => {
    try {
      const savedCoins = localStorage.getItem('coins');
      if (savedCoins) setCoins(Number(savedCoins));
      
      const savedData = localStorage.getItem('hamsterData');
      if (savedData) {
        const data = JSON.parse(savedData);
        if (data.tapPower) setTapPower(data.tapPower);
        if (data.autoClicker) setAutoClicker(data.autoClicker);
        if (data.totalTaps) setTotalTaps(data.totalTaps);
        if (data.level) setLevel(data.level);
        if (data.maxEnergy) setMaxEnergy(data.maxEnergy);
        if (data.energy) setEnergy(data.energy);
      }
    } catch (e) {
      console.log("Error loading data:", e);
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('coins', coins.toString());
      localStorage.setItem('hamsterData', JSON.stringify({
        tapPower,
        autoClicker,
        totalTaps,
        level,
        maxEnergy,
        energy
      }));
    } catch (e) {
      console.log("Error saving data:", e);
    }
  }, [coins, tapPower, autoClicker, totalTaps, level, maxEnergy, energy]);

  useEffect(() => {
    if (autoClicker === 0) return;
    const interval = setInterval(() => {
      if (activeTab === 'game') {
        setCoins(prev => prev + autoClicker * 0.1);
      }
    }, 100);
    return () => clearInterval(interval);
  }, [autoClicker, activeTab]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (activeTab === 'game' && energy < maxEnergy) {
        setEnergy(prev => Math.min(prev + 5, maxEnergy));
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [maxEnergy, energy, activeTab]);

  useEffect(() => {
    const newLevel = Math.floor(totalTaps / 1000) + 1;
    if (newLevel > level) {
      setLevel(newLevel);
      setMaxEnergy(prev => prev + 500);
      setEnergy(prev => prev + 500);
      showNotificationMessage(`Level ${newLevel} achieved!`);
    }
  }, [totalTaps]);

  useEffect(() => {
    if (combo > 0) {
      if (comboTimeoutRef.current) clearTimeout(comboTimeoutRef.current);
      comboTimeoutRef.current = setTimeout(() => {
        setCombo(0);
      }, 2000);
    }
    return () => {
      if (comboTimeoutRef.current) clearTimeout(comboTimeoutRef.current);
    };
  }, [combo]);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        let { hours, minutes, seconds } = prev;
        if (seconds > 0) {
          return { ...prev, seconds: seconds - 1 };
        } else if (minutes > 0) {
          return { hours, minutes: minutes - 1, seconds: 59 };
        } else if (hours > 0) {
          return { hours: hours - 1, minutes: 59, seconds: 59 };
        }
        return { hours: 24, minutes: 0, seconds: 0 };
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const handleKeyPress = (event) => {
      if (event.key === 'e' || event.key === 'E') {
        resetGame();
      }
    };
    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, []);

  const showNotificationMessage = (message) => {
    setShowNotification(message);
    setTimeout(() => setShowNotification(null), 2000);
  };

  const handleTap = (e) => {
    if (energy < tapPower) {
      showNotificationMessage("Not enough energy!");
      return;
    }

    const rect = canvasRef.current?.getBoundingClientRect();
    const x = e.clientX - (rect?.left || 0);
    const y = e.clientY - (rect?.top || 0);

    const comboBonus = 1 + (combo * 0.05);
    const earned = Math.floor(tapPower * comboBonus);
    
    setClicks(prev => [...prev, { id: Date.now(), x, y, value: earned }]);
    setCoins(prev => prev + earned);
    setTotalTaps(prev => prev + 1);
    setEnergy(prev => prev - tapPower);
    setPressed(true);
    setCombo(prev => prev + 1);
    
    setTimeout(() => setPressed(false), 150);
    setTimeout(() => {
      setClicks(prev => prev.slice(1));
    }, 600);
  };

  const upgrades = [
    { id: 1, name: 'Boost Power', cost: 500, power: 2, desc: 'Increase tap power' },
    { id: 2, name: 'Auto Clicker', cost: 2000, passive: 2, desc: 'Auto earn per second' },
    { id: 3, name: 'Mega Boost', cost: 5000, power: 10, desc: 'Big power boost' },
    { id: 4, name: 'Energy Limit', cost: 3000, energyUp: 500, desc: 'Increase max energy' },
    { id: 5, name: 'Golden Hand', cost: 10000, power: 25, desc: 'Legendary power' },
    { id: 6, name: 'Super Auto', cost: 15000, passive: 10, desc: 'Fast auto earnings' }
  ];

  const buyUpgrade = (upgrade) => {
    if (coins >= upgrade.cost) {
      setCoins(prev => prev - upgrade.cost);
      if (upgrade.power) {
        setTapPower(prev => prev + upgrade.power);
        showNotificationMessage(`${upgrade.name} purchased! +${upgrade.power} power`);
      }
      if (upgrade.passive) {
        setAutoClicker(prev => prev + upgrade.passive);
        showNotificationMessage(`${upgrade.name} purchased! +${upgrade.passive}/s`);
      }
      if (upgrade.energyUp) {
        setMaxEnergy(prev => prev + upgrade.energyUp);
        setEnergy(prev => prev + upgrade.energyUp);
        showNotificationMessage(`${upgrade.name} purchased! +${upgrade.energyUp} energy`);
      }
    } else {
      showNotificationMessage("Not enough coins!");
    }
  };

  const resetGame = () => {
    setCoins(0);
    setTapPower(12);
    setAutoClicker(0);
    setTotalTaps(0);
    setLevel(1);
    setMaxEnergy(6500);
    setEnergy(6500);
    setCombo(0);
    try {
      localStorage.clear();
    } catch(e) {}
    showNotificationMessage("Game has been reset!");
  };

  const marketsData = [
    { name: 'Top 10 cmc pairs', profit: '1.61K', levelReq: 1 },
    { name: 'Margin trading x10', profit: '5.5K', levelReq: 5 },
    { name: 'Margin trading x20', profit: '5.5K', levelReq: 10 },
    { name: 'Margin trading x30', profit: '5.5K', levelReq: 15 },
    { name: 'Margin trading x50', profit: '5.5K', levelReq: 20 }
  ];

  const teamData = [
    { name: 'Meme coins', profit: '2.2K', levelReq: 3 },
    { name: 'Meme coins', profit: '2.2K', levelReq: 8 },
    { name: 'Meme coin', profit: '312.2K', levelReq: 25 },
    { name: 'Meme coin', profit: '312.2K', levelReq: 30 }
  ];

  const IconHome = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
      <polyline points="9 22 9 12 15 12 15 22"/>
    </svg>
  );

  const IconPickaxe = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M14.5 3.5L20.5 9.5"/>
      <path d="M9.5 14.5L3.5 20.5"/>
      <path d="M12 12L9.5 14.5"/>
      <path d="M14.5 9.5L12 12"/>
      <path d="M20.5 3.5L12 12"/>
    </svg>
  );

  const IconUsers = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
      <circle cx="9" cy="7" r="4"/>
      <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
      <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
    </svg>
  );

  const IconGift = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="20 12 20 22 4 22 4 12"/>
      <rect x="2" y="7" width="20" height="5"/>
      <line x1="12" y1="22" x2="12" y2="7"/>
      <path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"/>
      <path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"/>
    </svg>
  );

  const IconRocket = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/>
      <path d="M12 15l-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/>
      <path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/>
      <path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/>
    </svg>
  );

  const IconSettings = () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="3"/>
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>
    </svg>
  );

  const IconRefresh = () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ff6666" strokeWidth="2">
      <path d="M23 4v6h-6"/>
      <path d="M1 20v-6h6"/>
      <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
    </svg>
  );

  const IconCalendar = () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#FFD700" strokeWidth="2">
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
      <line x1="16" y1="2" x2="16" y2="6"/>
      <line x1="8" y1="2" x2="8" y2="6"/>
      <line x1="3" y1="10" x2="21" y2="10"/>
    </svg>
  );

  const IconZap = () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#FFD700" strokeWidth="2">
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
    </svg>
  );

  const IconBarChart = () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#FFD700" strokeWidth="2">
      <line x1="18" y1="20" x2="18" y2="10"/>
      <line x1="12" y1="20" x2="12" y2="4"/>
      <line x1="6" y1="20" x2="6" y2="14"/>
    </svg>
  );

  const IconLandmark = () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#FFD700" strokeWidth="2">
      <polygon points="12 2 2 7 12 12 22 7 12 2"/>
      <polyline points="2 17 12 22 22 17"/>
      <polyline points="2 12 12 17 22 12"/>
    </svg>
  );

  const IconBadgeDollar = () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#FFD700" strokeWidth="2">
      <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
      <circle cx="12" cy="12" r="3"/>
    </svg>
  );

  const renderGameTab = () => (
    <div style={{
      flex: 2,
      background: 'rgba(255,255,255,0.05)',
      borderRadius: '24px',
      padding: 'clamp(20px, 4vw, 40px)',
      backdropFilter: 'blur(10px)',
      border: '1px solid rgba(255,255,255,0.1)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center'
    }}>
      <div style={{ width: '100%', marginBottom: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '8px' }}>
          <span>Level {level}</span>
          <span>Next: {((level * 1000) - (totalTaps % 1000))} taps</span>
        </div>
        <div style={{ width: '100%', height: '8px', background: 'rgba(255,255,255,0.1)', borderRadius: '10px', overflow: 'hidden' }}>
          <div style={{
            width: `${((totalTaps % 1000) / 1000) * 100}%`,
            height: '100%',
            background: 'linear-gradient(90deg, #FFD700, #FFA500)',
            borderRadius: '10px',
            transition: 'width 0.3s'
          }} />
        </div>
      </div>

      <div style={{ textAlign: 'center', marginBottom: '30px' }}>
        <p style={{ fontSize: '13px', opacity: 0.6 }}>TOTAL COINS</p>
        <h2 style={{
          fontSize: 'clamp(36px, 8vw, 64px)',
          fontWeight: '900',
          margin: 0,
          background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent'
        }}>
          ${Math.floor(coins).toLocaleString()}
        </h2>
      </div>

      <div style={{ width: '100%', maxWidth: '400px', marginBottom: '30px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '8px' }}>
          <span>ENERGY</span>
          <span style={energy < 100 ? { color: '#FF6B6B' } : {}}>{Math.floor(energy)} / {maxEnergy}</span>
        </div>
        <div style={{ width: '100%', height: '12px', background: 'rgba(255,255,255,0.1)', borderRadius: '10px', overflow: 'hidden' }}>
          <div style={{
            width: `${(energy / maxEnergy) * 100}%`,
            height: '100%',
            background: energy < 200 ? 'linear-gradient(90deg, #FF6B6B, #FF4444)' : 'linear-gradient(90deg, #FFD700, #FF6B6B)',
            borderRadius: '10px',
            transition: 'width 0.3s'
          }} />
        </div>
      </div>

      {combo > 0 && (
        <div style={{ marginBottom: '20px', textAlign: 'center' }}>
          <span style={{ fontSize: '24px', fontWeight: 'bold', color: '#FF6B6B' }}>COMBO x{(1 + combo * 0.05).toFixed(2)}</span>
        </div>
      )}

      <div
        ref={canvasRef}
        onClick={handleTap}
        style={{
          width: 'clamp(200px, 40vw, 280px)',
          height: 'clamp(200px, 40vw, 280px)',
          background: energy >= tapPower
            ? 'linear-gradient(135deg, rgba(255,215,0,0.2), rgba(255,165,0,0.1))'
            : 'rgba(100,100,100,0.1)',
          borderRadius: '50%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: energy >= tapPower ? 'pointer' : 'not-allowed',
          position: 'relative',
          border: `3px solid ${energy >= tapPower ? '#FFD700' : '#666'}`,
          boxShadow: energy >= tapPower ? '0 10px 40px rgba(255,215,0,0.3)' : 'none',
          transform: pressed ? 'scale(0.95)' : 'scale(1)',
          transition: 'transform 0.1s',
          opacity: energy >= tapPower ? 1 : 0.6
        }}
      >
        <img
          src={hamsterImage}
          alt="Hamster"
          style={{
            width: '85%',
            height: '85%',
            objectFit: 'contain',
            borderRadius: '50%',
            pointerEvents: 'none',
            userSelect: 'none'
          }}
          draggable="false"
        />

        {clicks.map(click => (
          <div
            key={click.id}
            style={{
              position: 'absolute',
              left: click.x,
              top: click.y,
              fontSize: 'clamp(20px, 5vw, 32px)',
              fontWeight: 'bold',
              color: '#FFD700',
              pointerEvents: 'none',
              textShadow: '0 2px 10px rgba(0,0,0,0.5)',
              animation: 'float 0.8s forwards',
              zIndex: 10
            }}
          >
            +{click.value}
          </div>
        ))}
      </div>

      <div style={{ marginTop: '24px', display: 'flex', gap: '12px', flexWrap: 'wrap', justifyContent: 'center' }}>
        <div style={{ background: 'rgba(255,215,0,0.1)', padding: '8px 16px', borderRadius: '20px', fontSize: '12px' }}>
          Earn per tap: +{tapPower}
        </div>
        <div style={{ background: 'rgba(76,175,80,0.1)', padding: '8px 16px', borderRadius: '20px', fontSize: '12px' }}>
          Coins to level up: {((level * 1000) - (totalTaps % 1000)).toLocaleString()}
        </div>
        <div style={{ background: 'rgba(33,150,243,0.1)', padding: '8px 16px', borderRadius: '20px', fontSize: '12px' }}>
          Profit per hour: +{(autoClicker * 3600 / 1000).toFixed(2)}K
        </div>
      </div>
    </div>
  );

  const renderMineTab = () => (
    <div style={{
      flex: 2,
      background: 'rgba(255,255,255,0.05)',
      borderRadius: '24px',
      padding: '24px',
      backdropFilter: 'blur(10px)',
      border: '1px solid rgba(255,255,255,0.1)',
      overflowY: 'auto',
      maxHeight: 'calc(100vh - 200px)'
    }}>
      <div style={{
        background: 'linear-gradient(135deg, rgba(255,215,0,0.15), rgba(255,165,0,0.05))',
        borderRadius: '20px',
        padding: '20px',
        marginBottom: '24px',
        border: '1px solid rgba(255,215,0,0.3)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '16px'
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <IconCalendar />
            <span style={{ fontSize: '14px', opacity: 0.7 }}>DAILY COMBO</span>
          </div>
          <p style={{ fontSize: '28px', fontWeight: 'bold', margin: 0, color: '#FFD700' }}>+5,000,000</p>
        </div>
        <div style={{ background: 'rgba(255,215,0,0.2)', padding: '12px 20px', borderRadius: '40px', textAlign: 'center' }}>
          <p style={{ fontSize: '12px', margin: 0, opacity: 0.7 }}>Time remaining</p>
          <p style={{ fontSize: '20px', fontWeight: 'bold', margin: 0, color: '#FFD700' }}>
            {String(timeLeft.hours).padStart(2, '0')}:
            {String(timeLeft.minutes).padStart(2, '0')}:
            {String(timeLeft.seconds).padStart(2, '0')}
          </p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px', marginBottom: '24px' }}>
        <div style={{ background: 'rgba(255,255,255,0.08)', borderRadius: '16px', padding: '16px', border: '1px solid rgba(255,255,255,0.1)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
            <IconLandmark />
            <span style={{ fontSize: '12px', opacity: 0.7 }}>Licence</span>
          </div>
          <p style={{ fontSize: '16px', fontWeight: '600', margin: 0 }}>Japan</p>
        </div>
        <div style={{ background: 'rgba(255,255,255,0.08)', borderRadius: '16px', padding: '16px', border: '1px solid rgba(255,255,255,0.1)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
            <IconUsers />
            <span style={{ fontSize: '12px', opacity: 0.7 }}>QA team</span>
          </div>
          <p style={{ fontSize: '16px', fontWeight: '600', margin: 0 }}>Active</p>
        </div>
        <div style={{ background: 'rgba(255,255,255,0.08)', borderRadius: '16px', padding: '16px', border: '1px solid rgba(255,255,255,0.1)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
            <IconBadgeDollar />
            <span style={{ fontSize: '12px', opacity: 0.7 }}>Meme coins</span>
          </div>
          <p style={{ fontSize: '16px', fontWeight: '600', margin: 0 }}>Active</p>
        </div>
      </div>

      <div style={{ marginBottom: '24px' }}>
        <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <IconBarChart /> Markets
          <span style={{ fontSize: '12px', opacity: 0.6, marginLeft: 'auto' }}>Level {level} / 20</span>
        </h3>
        <div style={{ background: 'rgba(0,0,0,0.3)', borderRadius: '16px', overflow: 'hidden' }}>
          {marketsData.map((item, idx) => (
            <div
              key={idx}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '14px 20px',
                borderBottom: idx < marketsData.length - 1 ? '1px solid rgba(255,255,255,0.05)' : 'none',
                opacity: level >= item.levelReq ? 1 : 0.4
              }}
            >
              <span style={{ fontSize: '14px' }}>
                {item.name}
                {level < item.levelReq && (
                  <span style={{ fontSize: '11px', marginLeft: '8px', color: '#FFD700' }}>
                    (Locked Lvl {item.levelReq})
                  </span>
                )}
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span style={{ fontSize: '12px', opacity: 0.6 }}>Profit per hour</span>
                <span style={{ fontSize: '16px', fontWeight: '600', color: '#4CAF50' }}>+{item.profit}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <IconUsers /> PR and Team
          <span style={{ fontSize: '12px', opacity: 0.6, marginLeft: 'auto' }}>Level {level} / 30</span>
        </h3>
        <div style={{ background: 'rgba(0,0,0,0.3)', borderRadius: '16px', overflow: 'hidden' }}>
          {teamData.map((item, idx) => (
            <div
              key={idx}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '14px 20px',
                borderBottom: idx < teamData.length - 1 ? '1px solid rgba(255,255,255,0.05)' : 'none',
                opacity: level >= item.levelReq ? 1 : 0.4
              }}
            >
              <span style={{ fontSize: '14px' }}>
                {item.name}
                {level < item.levelReq && (
                  <span style={{ fontSize: '11px', marginLeft: '8px', color: '#FFD700' }}>
                    (Locked Lvl {item.levelReq})
                  </span>
                )}
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span style={{ fontSize: '12px', opacity: 0.6 }}>Profit per hour</span>
                <span style={{ fontSize: '16px', fontWeight: '600', color: '#4CAF50' }}>+{item.profit}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)',
      color: '#fff',
      padding: '16px',
      fontFamily: 'system-ui, -apple-system, sans-serif'
    }}>
      <style>{`
        @keyframes float {
          0% {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
          100% {
            opacity: 0;
            transform: translateY(-80px) scale(1.5);
          }
        }
        @keyframes slideIn {
          from {
            opacity: 0;
            transform: translateY(-20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .notification {
          animation: slideIn 0.3s ease-out;
        }
        button {
          transition: all 0.2s;
          cursor: pointer;
        }
        button:active {
          transform: scale(0.98);
        }
        ::-webkit-scrollbar {
          width: 6px;
        }
        ::-webkit-scrollbar-track {
          background: rgba(255, 255, 255, 0.1);
          border-radius: 10px;
        }
        ::-webkit-scrollbar-thumb {
          background: rgba(255, 215, 0, 0.5);
          border-radius: 10px;
        }
      `}</style>

      {showNotification && (
        <div className="notification" style={{
          position: 'fixed',
          top: '80px',
          left: '50%',
          transform: 'translateX(-50%)',
          background: 'rgba(0,0,0,0.9)',
          backdropFilter: 'blur(10px)',
          padding: '12px 24px',
          borderRadius: '40px',
          fontSize: '14px',
          fontWeight: 'bold',
          border: '1px solid rgba(255,215,0,0.5)',
          zIndex: 1000,
          whiteSpace: 'nowrap'
        }}>
          {showNotification}
        </div>
      )}

      <div style={{
        position: 'fixed',
        bottom: '20px',
        right: '20px',
        background: 'rgba(0,0,0,0.6)',
        backdropFilter: 'blur(10px)',
        padding: '8px 16px',
        borderRadius: '20px',
        fontSize: '12px',
        border: '1px solid rgba(255,215,0,0.3)',
        zIndex: 100,
        pointerEvents: 'none'
      }}>
        Press <kbd style={{
          background: 'rgba(255,215,0,0.2)',
          padding: '2px 8px',
          borderRadius: '8px',
          margin: '0 4px',
          fontWeight: 'bold',
          color: '#FFD700'
        }}>E</kbd> to reset game
      </div>

      <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '16px',
          marginBottom: '20px'
        }}>
          <div>
            <h1 style={{
              fontSize: 'clamp(28px, 5vw, 42px)',
              fontWeight: '800',
              margin: 0,
              background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 50%, #FF6B6B 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent'
            }}>
              HAMSTER KOMBAT
            </h1>
            <p style={{ fontSize: '12px', opacity: 0.7, margin: '4px 0 0 0' }}>
              BY NICK JAY • BINANCE
            </p>
          </div>
          <div style={{ display: 'flex', gap: '12px' }}>
            <div style={{ background: 'rgba(0,0,0,0.4)', borderRadius: '12px', padding: '8px 16px', textAlign: 'center' }}>
              <p style={{ fontSize: '10px', margin: 0, opacity: 0.6 }}>LEVEL</p>
              <p style={{ fontSize: '20px', fontWeight: 'bold', margin: 0, color: '#FFD700' }}>{level}</p>
            </div>
            <div style={{ background: 'rgba(0,0,0,0.4)', borderRadius: '12px', padding: '8px 16px', textAlign: 'center' }}>
              <p style={{ fontSize: '10px', margin: 0, opacity: 0.6 }}>TAPS</p>
              <p style={{ fontSize: '20px', fontWeight: 'bold', margin: 0, color: '#FFD700' }}>{totalTaps.toLocaleString()}</p>
            </div>
            <button onClick={resetGame} style={{
              background: 'rgba(255,100,100,0.2)',
              border: '1px solid rgba(255,100,100,0.3)',
              borderRadius: '12px',
              padding: '8px 12px'
            }}>
              <IconRefresh />
            </button>
          </div>
        </div>

        <div style={{
          display: 'flex',
          gap: '20px',
          flexDirection: window.innerWidth < 968 ? 'column' : 'row'
        }}>
          {activeTab === 'game' ? renderGameTab() : renderMineTab()}

          <div style={{ flex: 1, minWidth: '280px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{
              background: 'rgba(255,255,255,0.05)',
              borderRadius: '20px',
              padding: '20px',
              backdropFilter: 'blur(10px)',
              border: '1px solid rgba(255,255,255,0.1)'
            }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                marginBottom: '16px',
                paddingBottom: '12px',
                borderBottom: '1px solid rgba(255,255,255,0.1)'
              }}>
                <IconZap />
                <span style={{ fontWeight: '600' }}>UPGRADES</span>
              </div>
              <div style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
                maxHeight: '450px',
                overflowY: 'auto'
              }}>
                {upgrades.map(up => (
                  <button
                    key={up.id}
                    onClick={() => buyUpgrade(up)}
                    disabled={coins < up.cost}
                    style={{
                      width: '100%',
                      padding: '14px',
                      background: coins >= up.cost
                        ? 'linear-gradient(135deg, rgba(255,215,0,0.15), rgba(255,165,0,0.05))'
                        : 'rgba(100,100,100,0.1)',
                      border: `1px solid ${coins >= up.cost ? 'rgba(255,215,0,0.3)' : 'rgba(255,255,255,0.05)'}`,
                      borderRadius: '14px',
                      color: '#fff',
                      opacity: coins >= up.cost ? 1 : 0.5,
                      textAlign: 'left'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                          <span style={{ fontWeight: '600' }}>{up.name}</span>
                        </div>
                        <p style={{ margin: 0, fontSize: '11px', opacity: 0.6 }}>{up.desc}</p>
                        <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: '#FFD700' }}>
                          Cost: {up.cost.toLocaleString()}
                        </p>
                      </div>
                      <div style={{
                        background: 'rgba(255,215,0,0.2)',
                        padding: '6px 12px',
                        borderRadius: '20px',
                        fontSize: '12px',
                        fontWeight: 'bold'
                      }}>
                        {up.power ? `+${up.power}` : up.passive ? `+${up.passive}/s` : `+${up.energyUp}`}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(5, 1fr)',
              gap: '8px',
              background: 'rgba(0,0,0,0.3)',
              borderRadius: '20px',
              padding: '12px'
            }}>
              <button
                onClick={() => setActiveTab('game')}
                style={{
                  background: activeTab === 'game'
                    ? 'linear-gradient(135deg, rgba(255,215,0,0.3), rgba(255,165,0,0.15))'
                    : 'transparent',
                  border: activeTab === 'game' ? '1px solid rgba(255,215,0,0.5)' : 'none',
                  color: activeTab === 'game' ? '#FFD700' : '#fff',
                  fontSize: '11px',
                  padding: '8px 4px',
                  borderRadius: '12px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '4px'
                }}
              >
                <IconHome /> Exchange
              </button>
              <button
                onClick={() => setActiveTab('mine')}
                style={{
                  background: activeTab === 'mine'
                    ? 'linear-gradient(135deg, rgba(255,215,0,0.3), rgba(255,165,0,0.15))'
                    : 'transparent',
                  border: activeTab === 'mine' ? '1px solid rgba(255,215,0,0.5)' : 'none',
                  color: activeTab === 'mine' ? '#FFD700' : '#fff',
                  fontSize: '11px',
                  padding: '8px 4px',
                  borderRadius: '12px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '4px'
                }}
              >
                <IconPickaxe /> Mine
              </button>
              <button style={{
                background: 'transparent',
                border: 'none',
                color: '#fff',
                fontSize: '11px',
                padding: '8px 4px',
                borderRadius: '12px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '4px',
                opacity: 0.7
              }}>
                <IconUsers /> Friends
              </button>
              <button style={{
                background: 'transparent',
                border: 'none',
                color: '#fff',
                fontSize: '11px',
                padding: '8px 4px',
                borderRadius: '12px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '4px',
                opacity: 0.7
              }}>
                <IconGift /> Earn
              </button>
              <button style={{
                background: 'transparent',
                border: 'none',
                color: '#fff',
                fontSize: '11px',
                padding: '8px 4px',
                borderRadius: '12px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '4px',
                opacity: 0.7
              }}>
                <IconRocket /> Airdrop
              </button>
            </div>

            <button style={{
              padding: '14px',
              background: 'rgba(255,255,255,0.05)',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: '14px',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              fontSize: '14px'
            }}>
              <IconSettings /> Settings
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HamsterKombat;