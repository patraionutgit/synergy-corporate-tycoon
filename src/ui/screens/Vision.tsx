import { DEPT_ICONS, Icon, LockIcon, VisIcon } from '../../assets/icons';
import { BALANCE } from '../../content/balance';
import { DEPARTMENTS, DEPT_IDS, type DeptId } from '../../content/departments';
import { t } from '../../content/strings/i18n';
import { formatDuration, formatNumber } from '../../engine/format';
import { brandCost, campaignCost, campaignLeft, canBuyBrand, canLaunchCampaign } from '../../engine/brand';
import { isDeptUnlocked } from '../../engine/state';
import { canUpgradeVision, deptVisionPerSec, visPerSec, visionContribution, visionCost, visionMult } from '../../engine/vision';
import { getMods, useGame, useGameStore } from '../../store/gameStore';
import { ChunkyButton, OutlinedText } from '../components/basics';
import { deptName, resName } from '../helpers';

/** Personal Brand: VIS for a permanent production bonus. */
function BrandPanel() {
  const level = useGame((s) => s.brand ?? 0);
  const cost = useGame((s) => formatNumber(brandCost(s.brand ?? 0), s.settings.notation));
  const ratio = useGame((s) => Math.min(1, s.vis.div(brandCost(s.brand ?? 0)).toNumber()));
  const can = useGame((s) => canBuyBrand(s));
  const buy = useGameStore((s) => s.buyBrandLevel);
  const per = Math.round(BALANCE.brandBonusPerLevel * 100);
  return (
    <div className="panel" style={{ padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 8, borderColor: 'var(--gold)' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <OutlinedText size={18} color="var(--gold)">
          {t('brand.title')}
        </OutlinedText>
        <span className="ol ol-sm" style={{ fontSize: 14, color: 'var(--insight)' }}>
          {t('brand.level', { n: level })}
        </span>
      </div>
      <div style={{ font: '800 13px/1.35 var(--font-body)', color: 'var(--text-soft)' }}>{t('brand.body', { pct: per })}</div>
      <div style={{ height: 14, border: '3px solid var(--outline)', borderRadius: 999, background: 'var(--panel-border)', overflow: 'hidden' }}>
        <div style={{ height: '100%', width: `${ratio * 100}%`, background: can ? 'var(--green)' : 'var(--gold)' }} />
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ flex: 1, font: '900 14px var(--font-body)', color: 'var(--green)' }}>{t('brand.bonus', { pct: per * level })}</span>
        <ChunkyButton tone={can ? 'gold' : 'grey'} disabled={!can} className={can ? 'glow' : ''} onClick={buy} size={15} style={{ minWidth: 150 }}>
          <VisIcon size={16} /> {can ? t('brand.buy', { cost }) : t('brand.needs', { cost })}
        </ChunkyButton>
      </div>
    </div>
  );
}

/** Campaign: VIS for x2 production in one department for 15 minutes. */
function CampaignButton({ dept }: { dept: DeptId }) {
  const left = useGame((s) => campaignLeft(s, dept));
  const cost = useGame((s) => formatNumber(campaignCost(s, getMods()), s.settings.notation));
  const can = useGame((s) => canLaunchCampaign(s, dept, getMods()));
  const launch = useGameStore((s) => s.launchCampaign);
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <span style={{ flex: 1, font: '800 12px var(--font-body)', color: 'var(--text-soft)' }}>
        {t('campaign.body', { x: BALANCE.campaignMult, res: resName(dept), min: Math.round(BALANCE.campaignSec / 60) })}
      </span>
      {left > 0 ? (
        <span className="ol ol-sm" style={{ minWidth: 150, textAlign: 'center', fontSize: 15, background: '#9E7BEA', border: '3px solid var(--outline)', borderRadius: 8, padding: '6px 8px' }}>
          ⚡ {t('campaign.active', { time: formatDuration(left) })}
        </span>
      ) : (
        <ChunkyButton tone={can ? 'purple' : 'grey'} disabled={!can} onClick={() => launch(dept)} size={15} style={{ minWidth: 150 }}>
          <VisIcon size={16} /> {t('campaign.button', { cost })}
        </ChunkyButton>
      )}
    </div>
  );
}

function VisionRow({ dept }: { dept: DeptId }) {
  const unlocked = useGame((s) => isDeptUnlocked(s, dept));
  const level = useGame((s) => s.depts[dept].vision);
  const stock = useGame((s) => formatNumber(s.depts[dept].resource, s.settings.notation));
  const ratio = useGame((s) => Math.min(1, s.depts[dept].resource.div(visionCost(s.depts[dept].vision)).toNumber()));
  const can = useGame((s) => canUpgradeVision(s, dept));
  const rate = useGame((s) => formatNumber(deptVisionPerSec(s, dept, getMods()), s.settings.notation));
  const notation = useGame((s) => s.settings.notation);
  const mult = useGame((s) => visionMult(s, dept));
  const upgrade = useGameStore((s) => s.upgradeVisionLevel);
  const unit = t(`dept.${dept}.unitShort`);
  const req = DEPARTMENTS[dept].unlock;
  const unlockText = req ? t('vision.locked', { amount: formatNumber(req.amount, notation), after: resName(req.after) }) : '';
  const cost = formatNumber(visionCost(level), notation);

  if (!unlocked) {
    return (
      <div className="panel" style={{ padding: '10px 12px', display: 'flex', alignItems: 'center', gap: 12, opacity: 0.8 }}>
        <LockIcon size={40} />
        <div>
          <OutlinedText size={18}>{deptName(dept).toUpperCase()}</OutlinedText>
          <div style={{ font: '800 13px var(--font-body)', color: 'var(--text-soft)' }}>{unlockText}</div>
        </div>
      </div>
    );
  }
  return (
    <div className="panel" style={{ padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div
          style={{
            width: 56,
            height: 56,
            flexShrink: 0,
            borderRadius: 999,
            background: 'var(--blue)',
            border: '4px solid var(--outline)',
            boxShadow: 'inset 0 -6px 0 var(--blue-shade)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon spec={DEPT_ICONS[dept]} size={32} />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
            <OutlinedText size={18}>{deptName(dept).toUpperCase()}</OutlinedText>
            <span className="ol ol-sm" style={{ fontSize: 14, color: 'var(--insight)' }}>
              {t('vision.level', { n: level })}
            </span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6, font: '800 13px var(--font-body)', color: 'var(--text-soft)' }}>
            <span>
              {stock} {unit}
            </span>
            <span style={{ color: 'var(--gold)', display: 'flex', alignItems: 'center', gap: 3 }}>
              <VisIcon size={13} /> {t('vision.perSec', { n: rate })}
            </span>
          </div>
        </div>
      </div>
      <div style={{ height: 14, border: '3px solid var(--outline)', borderRadius: 999, background: 'var(--panel-border)', overflow: 'hidden' }}>
        <div style={{ height: '100%', width: `${ratio * 100}%`, background: can ? 'var(--green)' : 'var(--gold)' }} />
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ flex: 1, font: '800 12px var(--font-body)', color: 'var(--text-soft)' }}>
          {t('vision.gives', { n: formatNumber((visionContribution(level + 1) - visionContribution(level)) * mult, notation) })}
        </span>
        <ChunkyButton tone={can ? 'green' : 'grey'} disabled={!can} className={can ? 'glow' : ''} onClick={() => upgrade(dept)} size={15} style={{ minWidth: 150 }}>
          {can ? t('vision.upgrade', { cost, unit }) : t('vision.needs', { cost, unit })}
        </ChunkyButton>
      </div>
      <CampaignButton dept={dept} />
    </div>
  );
}

export function VisionScreen() {
  const total = useGame((s) => formatNumber(visPerSec(s, getMods()), s.settings.notation));
  return (
    <div className="screen carpet">
      <header style={{ background: 'var(--topbar)', borderBottom: '4px solid var(--topbar-dark)', padding: 'calc(16px + var(--safe-top)) 14px 12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <OutlinedText size={26}>{t('vision.title')}</OutlinedText>
          <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <VisIcon size={26} />
            <OutlinedText size={24} color="var(--gold)">
              {t('vision.perSec', { n: total })}
            </OutlinedText>
          </span>
        </div>
        <div style={{ font: '800 13px/1.35 var(--font-body)', color: 'var(--text-soft)', marginTop: 6 }}>{t('vision.body')}</div>
      </header>
      <div className="scroll" style={{ padding: '14px 12px calc(var(--tabbar-h) + var(--safe-bottom) + 16px)', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ font: '800 13px var(--font-body)', color: 'var(--text-soft)', textAlign: 'center' }}>{t('vision.base', { n: BALANCE.visBasePerSec })}</div>
        <BrandPanel />
        {DEPT_IDS.map((d) => (
          <VisionRow key={d} dept={d} />
        ))}
      </div>
    </div>
  );
}
