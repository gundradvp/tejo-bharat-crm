import { Link } from 'react-router-dom';
import {
  Globe,
  Building2,
  Zap,
  Sun,
  Cpu,
  Calendar,
  IndianRupee,
  ExternalLink,
  Phone,
  Mail,
  ShieldCheck,
  UserCheck,
  Search,
  Loader2,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import {
  NationalPortalSummary,
  NationalPortalFullDetail,
  isTejoBharatVendor,
  buildNationalPortalAppUrl,
} from '../../lib/nationalPortalApi';
import type { VendorContact } from '../../types/vendorCRM';

interface LostCustomerNationalPortalCardProps {
  variant: 'inline' | 'compact' | 'detailed';
  npApp: NationalPortalSummary | null;
  detail?: NationalPortalFullDetail | null;
  allMatches?: NationalPortalSummary[];
  vendorContact?: VendorContact | null;
  loading?: boolean;
  fallbackSearch?: string | null;
  onInspectNpApp?: (summary: NationalPortalSummary) => void;
}

function formatDateValue(val?: string | null): string {
  if (!val) return '';
  const d = new Date(val);
  if (!Number.isNaN(d.getTime())) {
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  }
  return String(val);
}

function getInstallationSummaryBits(npApp: NationalPortalSummary, detail?: NationalPortalFullDetail | null) {
  const parts: string[] = [];
  const cap = detail?.pvCapacity || detail?.appliedCapacity || npApp.cap;
  if (cap > 0) parts.push(`${cap} kW`);

  const modCount = detail?.moduleList?.length || npApp.modulesCount;
  const modMfr = npApp.moduleMfr || detail?.moduleList?.[0]?.manufacturerName;
  if (modCount > 0 || modMfr) {
    parts.push(`${modCount > 0 ? `${modCount} Panel${modCount > 1 ? 's' : ''}` : 'Panels'}${modMfr ? ` (${modMfr})` : ''}`);
  }

  const invCount = detail?.inverterList?.length || npApp.invertersCount;
  const invMfr = npApp.invMfr || detail?.inverterList?.[0]?.manufacturerName;
  if (invCount > 0 || invMfr) {
    parts.push(`${invMfr || `${invCount} Inverter${invCount > 1 ? 's' : ''}`}`);
  }

  const netMeter = detail?.netMeteringDate || npApp.netMeterDate;
  if (netMeter) {
    parts.push(`Net Meter: ${formatDateValue(netMeter)}`);
  }

  return parts;
}

export default function LostCustomerNationalPortalCard({
  variant,
  npApp,
  detail,
  allMatches,
  vendorContact,
  loading = false,
  fallbackSearch,
  onInspectNpApp,
}: LostCustomerNationalPortalCardProps) {
  const searchHint = npApp
    ? npApp.appNum || npApp.sc || npApp.id
    : (fallbackSearch || '').trim();
  const portalUrl = buildNationalPortalAppUrl({
    appId: npApp?.id || null,
    search: searchHint || null,
  });

  if (variant === 'inline') {
    if (loading) {
      return <Loader2 className="w-3 h-3 text-teal-500 animate-spin flex-shrink-0" />;
    }
    if (!npApp) {
      return (
        <Link
          to={portalUrl}
          onClick={(e) => e.stopPropagation()}
          className="px-1.5 py-0.5 rounded text-[11px] font-medium flex-shrink-0 bg-gray-100 text-gray-600 hover:bg-gray-200 border border-gray-200 flex items-center gap-1"
          title="Search this lost customer in National Portal Apps"
        >
          <Globe className="w-3 h-3 text-gray-500" />
          <span>Check NP</span>
          <ExternalLink className="w-2.5 h-2.5" />
        </Link>
      );
    }

    const isOtherVendor = Boolean(npApp.vendor && !isTejoBharatVendor(npApp.vendor));
    return (
      <div className="flex items-center gap-1.5 flex-shrink-0" onClick={(e) => e.stopPropagation()}>
        {npApp.vendor && (
          <button
            type="button"
            onClick={() => onInspectNpApp?.(npApp)}
            className={`px-2 py-0.5 rounded text-[11px] font-semibold flex items-center gap-1 border transition-colors cursor-pointer max-w-[200px] truncate ${
              isOtherVendor
                ? 'bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100'
                : 'bg-teal-50 text-teal-800 border-teal-200 hover:bg-teal-100'
            }`}
            title={`${isOtherVendor ? 'New Vendor' : 'Portal Vendor'}: ${npApp.vendor}${npApp.step ? ` • Stage: ${npApp.step}` : ''}`}
          >
            <Building2 className={`w-3 h-3 flex-shrink-0 ${isOtherVendor ? 'text-amber-600' : 'text-teal-600'}`} />
            <span className="truncate">{isOtherVendor ? `New: ${npApp.vendor}` : npApp.vendor}</span>
          </button>
        )}
        {npApp.step && (
          <button
            type="button"
            onClick={() => onInspectNpApp?.(npApp)}
            className="px-1.5 py-0.5 rounded text-[11px] font-medium bg-teal-50 text-teal-800 border border-teal-200 hover:bg-teal-100 cursor-pointer"
            title={`National Portal stage: ${npApp.step}${npApp.cap ? ` • ${npApp.cap} kW` : ''}`}
          >
            {npApp.step}{npApp.cap ? ` · ${npApp.cap}kW` : ''}
          </button>
        )}
        <Link
          to={portalUrl}
          className="px-1.5 py-0.5 rounded text-[11px] font-semibold bg-teal-700 text-white hover:bg-teal-800 flex items-center gap-1 transition-colors"
          title={`Open NP App #${npApp.id} in National Portal Apps`}
        >
          <Globe className="w-3 h-3" />
          <span>NP</span>
          <ExternalLink className="w-2.5 h-2.5" />
        </Link>
      </div>
    );
  }

  if (variant === 'compact') {
    if (loading) {
      return (
        <div
          className="mt-2.5 p-2 rounded-lg bg-slate-50 border border-slate-200 flex items-center gap-2 text-xs text-slate-500"
          onClick={(e) => e.stopPropagation()}
        >
          <Loader2 className="w-3.5 h-3.5 animate-spin text-teal-600" />
          <span>Checking National Portal for new vendor & installation...</span>
        </div>
      );
    }

    if (!npApp) {
      return (
        <div
          className="mt-2.5 p-2 rounded-lg bg-gray-50 border border-gray-200 flex items-center justify-between gap-2 text-xs"
          onClick={(e) => e.stopPropagation()}
        >
          <span className="text-gray-500 flex items-center gap-1.5">
            <Globe className="w-3.5 h-3.5 text-gray-400" />
            Not matched in National Portal Apps
          </span>
          <Link
            to={portalUrl}
            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white border border-gray-300 text-gray-700 hover:bg-gray-100 font-medium transition-colors"
          >
            <Search className="w-3 h-3" />
            Search NP App
          </Link>
        </div>
      );
    }

    const isOtherVendor = Boolean(npApp.vendor && !isTejoBharatVendor(npApp.vendor));
    const installBits = getInstallationSummaryBits(npApp, detail);

    return (
      <div
        className={`mt-2.5 p-2.5 rounded-lg border text-xs space-y-1.5 transition-colors ${
          isOtherVendor
            ? 'bg-amber-50/70 border-amber-200 hover:border-amber-300'
            : 'bg-teal-50/70 border-teal-200 hover:border-teal-300'
        }`}
        onClick={(e) => {
          e.stopPropagation();
          onInspectNpApp?.(npApp);
        }}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="inline-flex items-center gap-1 font-bold text-gray-900">
                <Globe className={`w-3.5 h-3.5 flex-shrink-0 ${isOtherVendor ? 'text-amber-600' : 'text-teal-600'}`} />
                {isOtherVendor ? 'New Vendor:' : 'NP Vendor:'}
              </span>
              <span
                className={`font-semibold truncate max-w-[210px] ${
                  isOtherVendor ? 'text-amber-900' : 'text-teal-900'
                }`}
                title={npApp.vendor || 'Not assigned yet'}
              >
                {npApp.vendor || 'Not assigned yet'}
              </span>
            </div>
            {vendorContact?.contactPersonMobile && (
              <div className="flex items-center gap-2 mt-0.5 text-[11px] text-gray-600">
                {vendorContact.contactPersonName && <span>{vendorContact.contactPersonName}</span>}
                <a
                  href={`tel:${vendorContact.contactPersonMobile}`}
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex items-center gap-0.5 text-teal-700 hover:underline font-medium"
                >
                  <Phone className="w-2.5 h-2.5" />
                  {vendorContact.contactPersonMobile}
                </a>
              </div>
            )}
          </div>
          <Link
            to={portalUrl}
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-teal-700 hover:bg-teal-800 text-white font-semibold text-[11px] flex-shrink-0 transition-colors"
            title={`Open NP #${npApp.id} in National Portal Apps`}
          >
            <span>NP App</span>
            <ExternalLink className="w-2.5 h-2.5" />
          </Link>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {npApp.step && (
            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-white/90 text-teal-900 border border-teal-200">
              ⚡ {npApp.step}
            </span>
          )}
          {installBits.map((bit) => (
            <span
              key={bit}
              className="px-1.5 py-0.5 rounded text-[11px] font-medium bg-white/80 text-gray-700 border border-gray-200/80"
            >
              {bit}
            </span>
          ))}
          {npApp.subsidyAmt > 0 && (
            <span className="px-1.5 py-0.5 rounded text-[11px] font-semibold bg-emerald-100/80 text-emerald-800 border border-emerald-200">
              Subsidy ₹{npApp.subsidyAmt.toLocaleString('en-IN')}
              {npApp.subsidyStatus ? ` (${npApp.subsidyStatus})` : ''}
            </span>
          )}
        </div>

        <div className="flex items-center justify-between text-[11px] text-gray-500 pt-0.5">
          <span className="font-mono truncate">
            {npApp.appNum || `NP #${npApp.id}`}
            {npApp.panelSerials && npApp.panelSerials.length > 0 ? ` • ${npApp.panelSerials.length} serials` : ''}
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onInspectNpApp?.(npApp);
            }}
            className="text-teal-700 hover:text-teal-900 font-semibold hover:underline cursor-pointer"
          >
            View Details →
          </button>
        </div>
      </div>
    );
  }

  // Detailed variant (CustomerOverview / CustomerDetailsForm)
  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-5 flex items-center gap-3 text-sm text-gray-500">
        <Loader2 className="w-5 h-5 animate-spin text-teal-600" />
        <span>Looking up National Portal application, new vendor & installation details...</span>
      </div>
    );
  }

  if (!npApp) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-gray-100 flex items-center justify-center flex-shrink-0">
              <Globe className="w-5 h-5 text-gray-400" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-gray-800">
                National Portal Vendor & Installation Lookup
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                No matching National Portal application was found automatically by SC number, application ref, or phone.
              </p>
            </div>
          </div>
          <Link
            to={portalUrl}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold transition-colors self-start sm:self-auto"
          >
            <Search className="w-3.5 h-3.5" />
            Search National Portal Apps
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    );
  }

  const isOtherVendor = Boolean(npApp.vendor && !isTejoBharatVendor(npApp.vendor));
  const panelList = detail?.moduleList && detail.moduleList.length > 0 ? detail.moduleList : null;
  const inverterList = detail?.inverterList && detail.inverterList.length > 0 ? detail.inverterList : null;
  const panelSerials = npApp.panelSerials || [];
  const invSerials = npApp.invSerials || [];
  const cap = detail?.pvCapacity || detail?.appliedCapacity || npApp.cap;
  const netMeterDate = detail?.netMeteringDate || npApp.netMeterDate;
  const submissionDate = detail?.appSubmissionDate || detail?.submittedDate || npApp.submissionDate;

  return (
    <div
      className={`bg-white rounded-xl border overflow-hidden ${
        isOtherVendor ? 'border-amber-300' : 'border-teal-200'
      }`}
    >
      {/* Header */}
      <div
        className={`px-5 py-4 border-b flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${
          isOtherVendor ? 'bg-amber-50/70 border-amber-200' : 'bg-teal-50/70 border-teal-200'
        }`}
      >
        <div className="flex items-start gap-3">
          <div
            className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${
              isOtherVendor ? 'bg-amber-100 text-amber-700' : 'bg-teal-100 text-teal-700'
            }`}
          >
            <Globe className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wide">
                National Portal — {isOtherVendor ? 'New Vendor & Installation' : 'Application & Installation'}
              </h2>
              {isOtherVendor ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-200/80 text-amber-950">
                  <AlertTriangle className="w-3 h-3" />
                  Switched Vendor
                </span>
              ) : null}
              {npApp.step && (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-white text-teal-900 border border-teal-200">
                  {npApp.step}
                </span>
              )}
            </div>
            <p className="text-xs text-gray-600 mt-0.5 font-mono">
              NP App #{npApp.id}
              {npApp.appNum ? ` • Reg: ${npApp.appNum}` : ''}
              {npApp.sc ? ` • SC: ${npApp.sc}` : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {onInspectNpApp && (
            <button
              type="button"
              onClick={() => onInspectNpApp(npApp)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-gray-300 text-gray-800 hover:bg-gray-50 text-xs font-semibold transition-colors cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
              Inspect NP Modal
            </button>
          )}
          <Link
            to={portalUrl}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold transition-colors"
          >
            <Globe className="w-3.5 h-3.5" />
            Open in National Portal App
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Body */}
      <div className="p-5 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* New Vendor Information */}
          <div className={`rounded-xl border p-4 ${isOtherVendor ? 'bg-amber-50/40 border-amber-200' : 'bg-gray-50 border-gray-200'}`}>
            <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2.5 flex items-center gap-1.5">
              <Building2 className={`w-3.5 h-3.5 ${isOtherVendor ? 'text-amber-600' : 'text-teal-600'}`} />
              {isOtherVendor ? 'New Vendor Information' : 'Vendor Information'}
            </h3>
            <p className="text-sm font-bold text-gray-900">
              {npApp.vendor || detail?.vendorName || 'No vendor assigned on portal yet'}
            </p>
            {vendorContact ? (
              <div className="mt-2.5 space-y-1 text-xs text-gray-600">
                {vendorContact.contactPersonName && (
                  <p className="flex items-center gap-1.5">
                    <UserCheck className="w-3.5 h-3.5 text-gray-400" />
                    <span>{vendorContact.contactPersonName}</span>
                  </p>
                )}
                {vendorContact.contactPersonMobile && (
                  <p className="flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-gray-400" />
                    <a href={`tel:${vendorContact.contactPersonMobile}`} className="text-teal-700 hover:underline font-medium">
                      {vendorContact.contactPersonMobile}
                    </a>
                  </p>
                )}
                {vendorContact.contactPersonEmail && (
                  <p className="flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-gray-400" />
                    <span className="truncate">{vendorContact.contactPersonEmail}</span>
                  </p>
                )}
                {vendorContact.district && (
                  <p className="text-[11px] text-gray-500">
                    District: {vendorContact.district}
                    {vendorContact.nationalInstallations ? ` • ${vendorContact.nationalInstallations} NP installations` : ''}
                  </p>
                )}
              </div>
            ) : (
              <p className="text-xs text-gray-500 mt-1">
                {npApp.district ? `Jurisdiction: ${npApp.district}${npApp.state ? `, ${npApp.state}` : ''}` : 'Matched from National Portal application record.'}
              </p>
            )}
          </div>

          {/* Portal Progress & Installation Milestones */}
          <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2.5 flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-teal-600" />
              Installation & Portal Status
            </h3>
            <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
              <div>
                <dt className="text-gray-400">System Capacity</dt>
                <dd className="font-semibold text-gray-900">{cap > 0 ? `${cap} kW` : '—'}</dd>
              </div>
              <div>
                <dt className="text-gray-400">Sanction Load</dt>
                <dd className="font-semibold text-gray-900">{npApp.sanctionLoad > 0 ? `${npApp.sanctionLoad} kW` : '—'}</dd>
              </div>
              <div>
                <dt className="text-gray-400">Net Metering Date</dt>
                <dd className="font-semibold text-gray-900 flex items-center gap-1">
                  {netMeterDate ? (
                    <>
                      <Calendar className="w-3 h-3 text-teal-600" />
                      {formatDateValue(netMeterDate)}
                    </>
                  ) : '—'}
                </dd>
              </div>
              <div>
                <dt className="text-gray-400">Submitted Date</dt>
                <dd className="font-medium text-gray-800">{submissionDate ? formatDateValue(submissionDate) : '—'}</dd>
              </div>
              {detail?.inspectionDate && (
                <div className="col-span-2">
                  <dt className="text-gray-400">Inspection</dt>
                  <dd className="font-medium text-gray-800">
                    {formatDateValue(detail.inspectionDate)}
                    {detail.inspectionByName ? ` • By ${detail.inspectionByName}` : ''}
                  </dd>
                </div>
              )}
              {(npApp.subsidyAmt > 0 || npApp.subsidyStatus) && (
                <div className="col-span-2 flex items-center gap-2 pt-1">
                  <IndianRupee className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="font-semibold text-emerald-800">
                    Subsidy: {npApp.subsidyAmt > 0 ? `₹${npApp.subsidyAmt.toLocaleString('en-IN')}` : '—'}
                    {npApp.subsidyStatus ? ` (${npApp.subsidyStatus})` : ''}
                  </span>
                </div>
              )}
            </dl>
          </div>
        </div>

        {/* Installed Equipment Information */}
        {(panelList || inverterList || panelSerials.length > 0 || invSerials.length > 0 || npApp.moduleMfr || npApp.invMfr) && (
          <div className="rounded-xl border border-gray-200 p-4 space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 flex items-center gap-1.5">
                <Sun className="w-3.5 h-3.5 text-orange-500" />
                Installed Equipment on National Portal
              </h3>
              {(npApp.hasDcr || detail?.dcrType) && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800">
                  <CheckCircle2 className="w-3 h-3" />
                  {detail?.dcrType || 'DCR Verified'}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              {/* Solar Panels */}
              <div className="bg-gray-50 rounded-lg p-3 space-y-1.5">
                <div className="font-semibold text-gray-700 flex items-center gap-1.5">
                  <Sun className="w-3.5 h-3.5 text-orange-500" />
                  Solar Panels ({panelList ? panelList.reduce((acc, m) => acc + (Number(m.qty) || m.serialNumbers?.length || 1), 0) : (npApp.modulesCount || panelSerials.length)})
                </div>
                {panelList ? (
                  panelList.map((m, i) => (
                    <div key={i} className="text-gray-700">
                      <span className="font-medium">{m.manufacturerName || npApp.moduleMfr || 'Module'}</span>
                      {m.capacity ? ` · ${m.capacity}W` : ''}
                      {m.qty ? ` × ${m.qty}` : ''}
                    </div>
                  ))
                ) : (
                  npApp.moduleMfr && <div className="text-gray-700 font-medium">{npApp.moduleMfr}</div>
                )}
                {panelSerials.length > 0 && (
                  <div className="font-mono text-[11px] text-gray-600 break-all">
                    Serials: {panelSerials.slice(0, 6).join(', ')}
                    {panelSerials.length > 6 ? ` +${panelSerials.length - 6} more` : ''}
                  </div>
                )}
              </div>

              {/* Inverters */}
              <div className="bg-gray-50 rounded-lg p-3 space-y-1.5">
                <div className="font-semibold text-gray-700 flex items-center gap-1.5">
                  <Cpu className="w-3.5 h-3.5 text-blue-500" />
                  Inverters ({inverterList ? inverterList.reduce((acc, inv) => acc + (Number(inv.qty) || inv.serialNumbers?.length || 1), 0) : (npApp.invertersCount || invSerials.length)})
                </div>
                {inverterList ? (
                  inverterList.map((inv, i) => (
                    <div key={i} className="text-gray-700">
                      <span className="font-medium">{inv.manufacturerName || npApp.invMfr || 'Inverter'}</span>
                      {inv.capacity ? ` · ${inv.capacity} kW` : ''}
                      {inv.phaseName ? ` (${inv.phaseName})` : ''}
                    </div>
                  ))
                ) : (
                  npApp.invMfr && <div className="text-gray-700 font-medium">{npApp.invMfr}</div>
                )}
                {invSerials.length > 0 && (
                  <div className="font-mono text-[11px] text-gray-600 break-all">
                    Serials: {invSerials.join(', ')}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Multiple Matching Applications Notice */}
        {allMatches && allMatches.length > 1 && (
          <div className="text-xs text-gray-500 flex items-center gap-2 flex-wrap pt-1">
            <span>Other NP records for this customer:</span>
            {allMatches.slice(1, 4).map((alt) => (
              <button
                key={alt.id}
                type="button"
                onClick={() => onInspectNpApp?.(alt)}
                className="px-2 py-0.5 rounded bg-gray-100 hover:bg-gray-200 text-gray-700 font-mono transition-colors cursor-pointer"
              >
                #{alt.id}{alt.vendor ? ` (${alt.vendor})` : ''} · {alt.step || 'Portal'}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
