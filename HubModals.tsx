import {
  ArrowLeft,
  Heart,
  HelpCircle,
  Package,
  Play,
  RotateCw,
  Shield,
  Sparkles,
  Star,
  Trophy,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import React from 'react';
import {
  COSTUMES,
  MISSIONS_CATALOG,
  THEME,
  UpgradeCardDef,
  WEAPONS,
} from './constants';
import {CostumeId, PersistentSave, UpgradeId, WeaponId} from './gameTypes';
import {MenuOverlay} from './utils/helper';

export interface ArmoryModalProps {
  save: PersistentSave;
  onUnlockWeapon: (id: WeaponId) => void;
  onEquipWeapon: (id: WeaponId) => void;
  onUpgradeWeapon: (id: WeaponId) => void;
  onClose: () => void;
}

export function ArmoryModal({
  save,
  onUnlockWeapon,
  onEquipWeapon,
  onUpgradeWeapon,
  onClose,
}: ArmoryModalProps) {
  const weaponIds: WeaponId[] = ['pistol', 'shotgun', 'machinegun'];
  return (
    <MenuOverlay tone="neutral" zIndex={55}>
      <div className="cc-panel w-full max-w-md max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col border border-amber-400/50 rounded-2xl p-4 [@media(max-height:450px)]:p-2.5 gap-3 [@media(max-height:450px)]:gap-1.5 text-white">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Zap size={20} className="text-amber-400 shrink-0" />
            <h2
              className="cc-title-grad text-2xl [@media(max-height:450px)]:text-xl tracking-wider"
              style={{fontFamily: THEME.fontDisplay}}>
              TACTICAL ARMORY
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-full bg-amber-500/20 border border-amber-400 text-amber-300 text-xs font-bold">
              {save.coins} COINS
            </span>
            <button
              type="button"
              onClick={onClose}
              className="min-w-[44px] min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 flex items-center justify-center text-white"
              aria-label="Close Armory">
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          {weaponIds.map((wid) => {
            const w = WEAPONS[wid];
            const unlocked = save.unlockedWeapons.includes(wid);
            const equipped = save.equippedWeapon === wid;
            const tier = save.weaponTiers[wid] ?? 1;
            const upgradeCost = 55 + tier * 45;
            const dmg = w.baseDamage + (tier - 1) * w.damagePerTier;

            return (
              <div
                key={wid}
                className={`rounded-xl p-3 border-2 flex flex-col gap-2 ${
                  equipped
                    ? 'bg-orange-500/15 border-orange-400'
                    : 'bg-slate-900/90 border-slate-700'
                }`}>
                <div className="flex items-center gap-3">
                  <div className="w-16 h-12 rounded-lg bg-slate-800/90 border border-slate-700 flex items-center justify-center p-1 shrink-0">
                    <img
                      src={`assets/images/${w.assetKey}.png`}
                      alt={w.name}
                      className="max-w-full max-h-full object-contain"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-white truncate">
                        {w.name}
                      </span>
                      {unlocked && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300 text-[10px] font-bold">
                          TIER {tier}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-300 leading-snug">
                      {w.tagline}
                    </p>
                    <div className="text-[11px] text-cyan-300 font-semibold mt-0.5">
                      DMG {dmg} · {w.fireRate.toFixed(1)}/s ·{' '}
                      {w.pellets > 1 ? `${w.pellets} Pellets` : `Crit ${Math.round(w.critChance * 100)}%`}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {!unlocked ? (
                    <button
                      type="button"
                      onClick={() => onUnlockWeapon(wid)}
                      className={`col-span-2 min-h-[44px] rounded-xl font-bold text-sm border-2 transition-colors ${
                        save.coins >= w.unlockCost
                          ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 border-amber-200'
                          : 'bg-slate-800 text-slate-400 border-slate-700'
                      }`}>
                      UNLOCK ({w.unlockCost} COINS)
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => onEquipWeapon(wid)}
                        className={`min-h-[44px] rounded-xl font-bold text-xs border-2 transition-colors ${
                          equipped
                            ? 'bg-emerald-500 text-slate-950 border-emerald-200'
                            : 'bg-slate-800 hover:bg-slate-700 text-white border-slate-600'
                        }`}>
                        {equipped ? 'EQUIPPED' : 'EQUIP'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpgradeWeapon(wid)}
                        disabled={tier >= 8}
                        className={`min-h-[44px] rounded-xl font-bold text-xs border-2 transition-colors ${
                          tier >= 8
                            ? 'bg-slate-800 text-emerald-300 border-slate-700'
                            : save.coins >= upgradeCost
                              ? 'bg-orange-500 hover:bg-orange-400 text-white border-orange-300'
                              : 'bg-slate-800 text-slate-400 border-slate-700'
                        }`}>
                        {tier >= 8 ? 'MAX TIER' : `UPGRADE (${upgradeCost})`}
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </MenuOverlay>
  );
}

export interface HeroModalProps {
  save: PersistentSave;
  onUnlockCostume: (id: CostumeId) => void;
  onEquipCostume: (id: CostumeId) => void;
  onUpgradePermHp: () => void;
  onUpgradePermSpeed: () => void;
  onClose: () => void;
}

export function HeroModal({
  save,
  onUnlockCostume,
  onEquipCostume,
  onUpgradePermHp,
  onUpgradePermSpeed,
  onClose,
}: HeroModalProps) {
  const costumeIds: CostumeId[] = ['commando', 'arctic', 'stealth', 'veteran'];
  const hpCost = 50 + save.permHpLevel * 45;
  const speedCost = 50 + save.permSpeedLevel * 45;

  return (
    <MenuOverlay tone="neutral" zIndex={55}>
      <div className="cc-panel w-full max-w-md max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col border border-cyan-400/50 rounded-2xl p-4 [@media(max-height:450px)]:p-2.5 gap-3 [@media(max-height:450px)]:gap-1.5 text-white">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Shield size={20} className="text-cyan-400 shrink-0" />
            <h2
              className="cc-title-grad text-2xl [@media(max-height:450px)]:text-xl tracking-wider"
              style={{fontFamily: THEME.fontDisplay}}>
              HERO &amp; GEAR
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-full bg-amber-500/20 border border-amber-400 text-amber-300 text-xs font-bold">
              {save.coins} COINS
            </span>
            <button
              type="button"
              onClick={onClose}
              className="min-w-[44px] min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 flex items-center justify-center text-white"
              aria-label="Close Hero">
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Permanent Stat Upgrades */}
        <div className="grid grid-cols-2 gap-2">
          <div className="bg-slate-900/90 border border-slate-700 rounded-xl p-2.5 flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-rose-300 flex items-center gap-1">
                <Heart size={14} /> BASE HP
              </span>
              <span className="text-[10px] font-bold text-slate-300">
                LV {save.permHpLevel}/6
              </span>
            </div>
            <div className="text-[11px] text-slate-300">
              +{save.permHpLevel * 20} Max Health
            </div>
            <button
              type="button"
              onClick={onUpgradePermHp}
              disabled={save.permHpLevel >= 6}
              className={`min-h-[40px] rounded-lg font-bold text-xs border transition-colors ${
                save.permHpLevel >= 6
                  ? 'bg-slate-800 text-emerald-300 border-slate-700'
                  : save.coins >= hpCost
                    ? 'bg-rose-500 hover:bg-rose-400 text-white border-rose-300'
                    : 'bg-slate-800 text-slate-400 border-slate-700'
              }`}>
              {save.permHpLevel >= 6 ? 'MAXED' : `+20 HP (${hpCost})`}
            </button>
          </div>

          <div className="bg-slate-900/90 border border-slate-700 rounded-xl p-2.5 flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-300 flex items-center gap-1">
                <Zap size={14} /> PAW SPEED
              </span>
              <span className="text-[10px] font-bold text-slate-300">
                LV {save.permSpeedLevel}/6
              </span>
            </div>
            <div className="text-[11px] text-slate-300">
              +{save.permSpeedLevel * 6}% Move Speed
            </div>
            <button
              type="button"
              onClick={onUpgradePermSpeed}
              disabled={save.permSpeedLevel >= 6}
              className={`min-h-[40px] rounded-lg font-bold text-xs border transition-colors ${
                save.permSpeedLevel >= 6
                  ? 'bg-slate-800 text-emerald-300 border-slate-700'
                  : save.coins >= speedCost
                    ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 border-emerald-200'
                    : 'bg-slate-800 text-slate-400 border-slate-700'
              }`}>
              {save.permSpeedLevel >= 6 ? 'MAXED' : `+6% SPD (${speedCost})`}
            </button>
          </div>
        </div>

        {/* Unlockable Costumes */}
        <div className="grid grid-cols-2 gap-2">
          {costumeIds.map((cid) => {
            const c = COSTUMES[cid];
            const unlocked = save.unlockedCostumes.includes(cid);
            const equipped = save.equippedCostume === cid;
            return (
              <div
                key={cid}
                className={`rounded-xl p-2.5 border-2 flex flex-col justify-between gap-2 ${
                  equipped
                    ? 'bg-cyan-500/15 border-cyan-400'
                    : 'bg-slate-900/90 border-slate-700'
                }`}>
                <div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-bold text-xs text-white truncate">
                      {c.name}
                    </span>
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-white shrink-0"
                      style={{backgroundColor: c.scarfColor}}
                    />
                  </div>
                  <p className="text-[11px] text-slate-300 leading-tight mt-0.5">
                    {c.description}
                  </p>
                </div>
                {!unlocked ? (
                  <button
                    type="button"
                    onClick={() => onUnlockCostume(cid)}
                    className={`min-h-[40px] rounded-lg font-bold text-xs border transition-colors ${
                      save.coins >= c.unlockCost
                        ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 border-amber-200'
                        : 'bg-slate-800 text-slate-400 border-slate-700'
                    }`}>
                    UNLOCK ({c.unlockCost})
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onEquipCostume(cid)}
                    className={`min-h-[40px] rounded-lg font-bold text-xs border transition-colors ${
                      equipped
                        ? 'bg-cyan-400 text-slate-950 border-cyan-200'
                        : 'bg-slate-800 hover:bg-slate-700 text-white border-slate-600'
                    }`}>
                    {equipped ? 'EQUIPPED' : 'WEAR'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </MenuOverlay>
  );
}

export interface MissionsModalProps {
  save: PersistentSave;
  onClaimMission: (id: string) => void;
  onClaimSupplyCrate: () => void;
  supplyClaimedThisSession: boolean;
  onClose: () => void;
}

export function MissionsModal({
  save,
  onClaimMission,
  onClaimSupplyCrate,
  supplyClaimedThisSession,
  onClose,
}: MissionsModalProps) {
  return (
    <MenuOverlay tone="neutral" zIndex={55}>
      <div className="cc-panel w-full max-w-md max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col border border-emerald-400/50 rounded-2xl p-4 [@media(max-height:450px)]:p-2.5 gap-3 [@media(max-height:450px)]:gap-1.5 text-white">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Trophy size={20} className="text-emerald-400 shrink-0" />
            <h2
              className="cc-title-grad text-2xl [@media(max-height:450px)]:text-xl tracking-wider"
              style={{fontFamily: THEME.fontDisplay}}>
              DAILY MISSIONS
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-full bg-amber-500/20 border border-amber-400 text-amber-300 text-xs font-bold">
              {save.coins} COINS
            </span>
            <button
              type="button"
              onClick={onClose}
              className="min-w-[44px] min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 flex items-center justify-center text-white"
              aria-label="Close Missions">
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Free Tactical Supply Drop Coin Crate */}
        <div className="rounded-xl p-2.5 bg-amber-500/15 border-2 border-amber-400/80 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Package size={20} className="text-amber-300 shrink-0" />
            <div className="min-w-0">
              <div className="text-xs font-bold text-amber-200">
                Tactical Supply Drop
              </div>
              <div className="text-[11px] text-slate-200">
                Free +50 bonus coins for your Armory
              </div>
            </div>
          </div>
          <button
            type="button"
            disabled={supplyClaimedThisSession}
            onClick={onClaimSupplyCrate}
            className={`min-h-[40px] px-3 rounded-lg font-bold text-xs shrink-0 border transition-colors ${
              supplyClaimedThisSession
                ? 'bg-slate-800 text-slate-400 border-slate-700'
                : 'bg-amber-400 hover:bg-amber-300 text-slate-950 border-amber-200'
            }`}>
            {supplyClaimedThisSession ? 'CLAIMED' : 'OPEN +50'}
          </button>
        </div>

        <div className="flex flex-col gap-2">
          {MISSIONS_CATALOG.map((m) => {
            const current = save.missions[m.statKey] ?? 0;
            const pct = Math.min(100, Math.round((current / m.target) * 100));
            const completed = current >= m.target;
            const claimed = save.missions.claimedIds.includes(m.id);

            return (
              <div
                key={m.id}
                className="rounded-xl p-2.5 bg-slate-900/90 border border-slate-700 flex items-center justify-between gap-2.5">
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-bold text-white truncate">
                    {m.title}
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden mt-1">
                    <div
                      className="h-full bg-emerald-400 transition-all"
                      style={{width: `${pct}%`}}
                    />
                  </div>
                  <div className="text-[10px] text-slate-300 mt-0.5">
                    {Math.min(current, m.target)} / {m.target} · Reward:{' '}
                    <span className="text-amber-300 font-bold">
                      +{m.rewardCoins} Coins
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!completed || claimed}
                  onClick={() => onClaimMission(m.id)}
                  className={`min-h-[40px] px-3 rounded-lg font-bold text-xs shrink-0 border transition-colors ${
                    claimed
                      ? 'bg-slate-800 text-emerald-400 border-slate-700'
                      : completed
                        ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-950 border-emerald-200'
                        : 'bg-slate-800 text-slate-400 border-slate-700'
                  }`}>
                  {claimed ? 'DONE' : completed ? 'CLAIM' : `${pct}%`}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </MenuOverlay>
  );
}

export interface UpgradeDraftModalProps {
  cards: UpgradeCardDef[];
  currentStacks: Partial<Record<UpgradeId, number>>;
  playerLevel: number;
  rerollAvailable: boolean;
  onPickCard: (id: UpgradeId) => void;
  onReroll: () => void;
}

export function UpgradeDraftModal({
  cards,
  currentStacks,
  playerLevel,
  rerollAvailable,
  onPickCard,
  onReroll,
}: UpgradeDraftModalProps) {
  return (
    <MenuOverlay tone="neutral" zIndex={50}>
      <div className="cc-panel w-full max-w-lg max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-center border border-cyan-400/50 rounded-2xl p-4 [@media(max-height:450px)]:p-2.5 gap-3 [@media(max-height:450px)]:gap-1.5 text-white">
        <div className="flex items-center justify-between w-full gap-2">
          <div className="flex items-center gap-2">
            <span className="cc-icon-badge" style={{'--cc-accent': '#22E5F6'} as React.CSSProperties}>
              <Sparkles size={18} />
            </span>
            <div className="flex flex-col">
              <span className="cc-eyebrow">
                <span className="cc-live-dot" /> Augment Draft
              </span>
              <h2
                className="cc-title-grad text-2xl sm:text-3xl [@media(max-height:450px)]:text-xl tracking-wider leading-none"
                style={{fontFamily: THEME.fontDisplay}}>
                LEVEL {playerLevel} UPGRADE!
              </h2>
            </div>
          </div>
          {rerollAvailable && (
            <button
              type="button"
              onClick={onReroll}
              className="min-h-[40px] px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs flex items-center gap-1 border border-amber-200 shrink-0 shadow-[0_0_18px_-6px_rgba(255,201,60,0.9)]">
              <RotateCw size={14} /> REROLL
            </button>
          )}
        </div>

        <p className="text-xs text-slate-300 [@media(max-height:450px)]:hidden">
          Choose 1 stackable tactical upgrade to power up your build
        </p>

        <div className="w-full grid grid-cols-1 [@media(max-height:450px)]:grid-cols-3 sm:grid-cols-3 gap-2">
          {cards.map((card, idx) => {
            const stack = currentStacks[card.id] ?? 0;
            return (
              <button
                key={card.id}
                type="button"
                autoFocus={idx === 0}
                onClick={() => onPickCard(card.id)}
                className="cc-card min-h-[76px] sm:min-h-[138px] [@media(max-height:450px)]:min-h-[100px] p-3 [@media(max-height:450px)]:p-2 text-left flex flex-col justify-between gap-1.5 active:scale-95"
                style={{'--cc-accent': card.accent} as React.CSSProperties}>
                <div className="flex items-center justify-between gap-1">
                  <span
                    className="px-1.5 py-0.5 rounded text-[10px] font-black text-slate-950 shadow-[0_0_12px_-3px_currentColor]"
                    style={{backgroundColor: card.accent}}>
                    {card.tag}
                  </span>
                  <span className="text-[10px] font-bold text-slate-300 tabular-nums">
                    LV {stack + 1}/{card.maxStacks}
                  </span>
                </div>
                <div className="font-bold text-sm [@media(max-height:450px)]:text-xs text-white leading-tight">
                  {card.name}
                </div>
                <div className="text-[11px] [@media(max-height:450px)]:text-[10px] text-slate-300 leading-snug">
                  {card.desc}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </MenuOverlay>
  );
}

export interface ReviveModalProps {
  onAcceptRevive: () => void;
  onDeclineRevive: () => void;
}

export function ReviveModal({
  onAcceptRevive,
  onDeclineRevive,
}: ReviveModalProps) {
  return (
    <MenuOverlay tone="danger" zIndex={50}>
      <div className="cc-panel w-full max-w-sm max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-center border border-rose-400/60 rounded-2xl p-5 [@media(max-height:450px)]:p-3 gap-3 [@media(max-height:450px)]:gap-1.5 text-white text-center">
        <Heart size={32} className="text-rose-400 [@media(max-height:450px)]:hidden" />
        <span className="cc-eyebrow">
          <span className="cc-live-dot" /> Emergency Protocol
        </span>
        <h2
          className="cc-title-grad text-3xl [@media(max-height:450px)]:text-2xl tracking-wider"
          style={{fontFamily: THEME.fontDisplay}}>
          TACTICAL REVIVE!
        </h2>
        <p className="text-sm [@media(max-height:450px)]:text-xs text-slate-200">
          Emergency Supply Drop ready! Restore 70% HP and unleash a radial shockwave (once per run).
        </p>
        <div className="w-full grid grid-cols-1 [@media(max-height:450px)]:grid-cols-2 gap-2">
          <button
            type="button"
            autoFocus
            onClick={onAcceptRevive}
            className="min-h-[48px] rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-black text-base border-2 border-emerald-200 flex items-center justify-center gap-2">
            <Sparkles size={18} /> REVIVE NOW
          </button>
          <button
            type="button"
            onClick={onDeclineRevive}
            className="min-h-[48px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-sm border border-slate-600">
            END RUN
          </button>
        </div>
      </div>
    </MenuOverlay>
  );
}

export interface HowToPlayModalProps {
  onClose: () => void;
}

export function HowToPlayModal({onClose}: HowToPlayModalProps) {
  return (
    <MenuOverlay tone="neutral" zIndex={65}>
      <div className="cc-panel w-full max-w-md max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col border border-amber-400/50 rounded-2xl p-5 [@media(max-height:450px)]:p-3 gap-3 [@media(max-height:450px)]:gap-1.5 text-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <HelpCircle size={20} className="text-amber-400" />
            <h2
              className="cc-title-grad text-2xl [@media(max-height:450px)]:text-xl tracking-wider"
              style={{fontFamily: THEME.fontDisplay}}>
              HOW TO PLAY
            </h2>
          </div>
          <button
            type="button"
            autoFocus
            onClick={onClose}
            className="min-h-[44px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm flex items-center gap-1">
            <ArrowLeft size={16} /> BACK
          </button>
        </div>

        <div className="flex flex-col gap-2 text-xs sm:text-sm text-slate-200 leading-relaxed">
          <div className="rounded-xl bg-slate-900/90 border border-slate-700 p-2.5">
            <span className="font-bold text-amber-300">Move &amp; Auto-Fire:</span>{' '}
            Use WASD / Arrow Keys or the left-thumb floating stick to weave around mutants. Your Commando Cat auto-aims and fires at the closest enemy!
          </div>
          <div className="rounded-xl bg-slate-900/90 border border-slate-700 p-2.5">
            <span className="font-bold text-cyan-300">Tactical Blast:</span>{' '}
            Eliminate mutants to charge your gauge to 100%, then press Space / E or tap BLAST to clear enemy shots and push back swarms.
          </div>
          <div className="rounded-xl bg-slate-900/90 border border-slate-700 p-2.5">
            <span className="font-bold text-emerald-300">Crates, Barrels &amp; Upgrades:</span>{' '}
            Shoot wooden crates for medkits and coins, detonate crimson hazard barrels for chain explosions, and grab XP crystals to draft stackable upgrade cards!
          </div>
          <div className="rounded-xl bg-slate-900/90 border border-slate-700 p-2.5">
            <span className="font-bold text-rose-300">Victory:</span>{' '}
            Survive 10 waves in the Abandoned City and defeat the Giant Rat King (watch for pulsing red telegraph danger zones!).
          </div>
        </div>
      </div>
    </MenuOverlay>
  );
}

export interface GameMenuModalProps {
  sfxMuted: boolean;
  musicMuted: boolean;
  assistOn: boolean;
  hapticsEnabled: boolean;
  onResume: () => void;
  onTryAgain: () => void;
  onToggleSfx: () => void;
  onToggleMusic: () => void;
  onToggleAssist: () => void;
  onToggleHaptics: () => void;
  onOpenHowToPlay: () => void;
  onQuitToMenu: () => void;
}

export function GameMenuModal({
  sfxMuted,
  musicMuted,
  assistOn,
  hapticsEnabled,
  onResume,
  onTryAgain,
  onToggleSfx,
  onToggleMusic,
  onToggleAssist,
  onToggleHaptics,
  onOpenHowToPlay,
  onQuitToMenu,
}: GameMenuModalProps) {
  return (
    <MenuOverlay tone="neutral" zIndex={50}>
      <div className="cc-panel w-full max-w-md max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-center border border-amber-400/50 rounded-2xl p-5 [@media(max-height:450px)]:p-3 gap-3 [@media(max-height:450px)]:gap-1.5 text-white">
        <div className="w-full flex items-center justify-between gap-2">
          <div className="flex flex-col">
            <span className="cc-eyebrow">
              <span className="cc-live-dot" /> Tactical Pause
            </span>
            <h2
              className="cc-title-grad text-3xl sm:text-4xl [@media(max-height:450px)]:text-2xl tracking-wider leading-tight"
              style={{fontFamily: THEME.fontDisplay}}>
              GAME MENU
            </h2>
          </div>
          <button
            type="button"
            onClick={onToggleHaptics}
            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[11px] font-bold text-slate-200">
            Vibration: {hapticsEnabled ? 'On' : 'Off'}
          </button>
        </div>

        {/* ONLY Resume is full-width (short-landscape <= 4 button rows total) */}
        <button
          type="button"
          autoFocus
          onClick={onResume}
          className="cc-cta [@media(max-height:450px)]:min-h-[42px]">
          <Play size={20} className="fill-current" /> <span className="text-base sm:text-lg [@media(max-height:450px)]:text-sm tracking-wide">RESUME</span>
        </button>

        {/* All secondary buttons in 2-col grid (3 rows + Resume = 4 rows total) */}
        <div className="w-full grid grid-cols-2 gap-2 [@media(max-height:450px)]:gap-1.5">
          <button
            type="button"
            onClick={onTryAgain}
            className="min-h-[48px] px-3 py-2 rounded-xl bg-orange-500 hover:bg-orange-400 text-white font-bold text-sm [@media(max-height:450px)]:text-xs border border-orange-300 flex items-center justify-center gap-1.5">
            <RotateCw size={16} /> Try Level Again
          </button>

          <button
            type="button"
            onClick={onQuitToMenu}
            className="min-h-[48px] px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-sm [@media(max-height:450px)]:text-xs border border-rose-400 flex items-center justify-center gap-1.5">
            <X size={16} /> Quit to Menu
          </button>

          <button
            type="button"
            onClick={onToggleMusic}
            className={`min-h-[48px] px-3 py-2 rounded-xl font-bold text-sm [@media(max-height:450px)]:text-xs border flex items-center justify-center gap-1.5 ${
              musicMuted
                ? 'bg-slate-800 text-slate-300 border-slate-600'
                : 'bg-emerald-600 text-white border-emerald-400'
            }`}>
            {musicMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
            Music: {musicMuted ? 'Off' : 'On'}
          </button>

          <button
            type="button"
            onClick={onToggleSfx}
            className={`min-h-[48px] px-3 py-2 rounded-xl font-bold text-sm [@media(max-height:450px)]:text-xs border flex items-center justify-center gap-1.5 ${
              sfxMuted
                ? 'bg-slate-800 text-slate-300 border-slate-600'
                : 'bg-emerald-600 text-white border-emerald-400'
            }`}>
            {sfxMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
            SFX: {sfxMuted ? 'Off' : 'On'}
          </button>

          <button
            type="button"
            onClick={onToggleAssist}
            className={`min-h-[48px] px-3 py-2 rounded-xl font-bold text-sm [@media(max-height:450px)]:text-xs border flex items-center justify-center gap-1.5 ${
              assistOn
                ? 'bg-cyan-500 text-slate-950 border-cyan-200'
                : 'bg-slate-800 text-slate-200 border-slate-600'
            }`}>
            <Star size={16} /> Assist: {assistOn ? 'On' : 'Off'}
          </button>

          <button
            type="button"
            onClick={onOpenHowToPlay}
            className="min-h-[48px] px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-sm [@media(max-height:450px)]:text-xs border border-slate-600 flex items-center justify-center gap-1.5">
            <HelpCircle size={16} /> How to Play
          </button>
        </div>
      </div>
    </MenuOverlay>
  );
}
