/**
 * report.js — Self-Contained Printable HTML / Save-as-PDF Engineering Report Generator
 * for Bevel & Hypoid Gear Design (ISO 23509, ISO 17485, ISO/TR 22849, ISO 10300-1/2/3).
 */
(function (root) {
    'use strict';

    function generateReport(state) {
        if (!state || !state.geom) {
            alert('Please run "Calculate All" before generating a report.');
            return;
        }
        const U = root.Units;
        const { geom, tol, design, rating, efficiency, forces, warnings, projectName, blankOpts } = state;
        const fL = v => U.format(v, 'length', undefined, true);
        const fA = v => U.formatAngle(v, 3);
        const fS = v => U.format(v, 'stress', undefined, true);
        const fF = v => U.format(v, 'force', undefined, true);
        const fT = v => U.format(v, 'torque', undefined, true);
        const fP = v => U.format(v, 'power', undefined, true);
        const fTemp = v => U.format(v, 'temp', 1, true);
        const fTol = v => v === null || v === undefined ? '—' : U.format(v, 'tolMicro', undefined, true);

        // Render light-theme 2D snapshots offscreen
        const snapAxial = document.createElement('canvas');
        snapAxial.width = 1100; snapAxial.height = 680;
        root.Graphics2D.renderAxialSection(snapAxial, geom, { ignoreViewState: true, lightTheme: true, blankOpts });
        const axialUrl = snapAxial.toDataURL('image/png');

        const snapMesh = document.createElement('canvas');
        snapMesh.width = 1100; snapMesh.height = 680;
        if (rating && rating.b1) {
            root.Graphics2D.renderVirtualToothMesh(snapMesh, geom, rating.b1.virtual, { ignoreViewState: true, lightTheme: true });
        }
        const meshUrl = snapMesh.toDataURL('image/png');

        const tolSvg = root.Graphics2D.buildToleranceChartSVG(tol, geom, true);

        const b1 = rating ? rating.b1 : null;
        const b2 = rating ? rating.b2 : null;
        const spec = rating ? rating.spectrum : null;
        const scuff = rating ? rating.scuffing : null;
        const scuffSvg = scuff ? root.Graphics2D.buildScuffingProfileSVG(scuff, true) : '';

        const warnHtml = (warnings || []).map(w =>
            `<li class="w-${w.severity}"><strong>[${w.code}]</strong> ${w.message}</li>`
        ).join('');

        const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>${projectName || 'Bevel Gear Design'} — Engineering Report</title>
<link href="https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Roboto', 'Segoe UI', system-ui, -apple-system, sans-serif; color: #1b1f26; background: #c5cbd3; padding: 24px; line-height: 1.45; }
    .sheet { max-width: 1020px; margin: 0 auto; background: #fff; padding: 32px 36px; border: 1px solid #aab2bd; border-radius: 6px; }
    .top-bar { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #ff800d; padding-bottom: 14px; margin-bottom: 20px; }
    h1 { font-size: 1.55rem; color: #1b1f26; }
    .meta { font-size: 0.85rem; color: #4b5563; margin-top: 4px; }
    .print-btn { background: #ff800d; color: #141517; border: 1px solid #ff800d; padding: 8px 16px; border-radius: 4px; font-family: inherit; font-weight: 600; cursor: pointer; }
    .print-btn:hover { background: #e87000; border-color: #e87000; }
    h2 { font-size: 1.06rem; color: #b34d00; border-bottom: 1px solid #d7dce2; padding-bottom: 4px; margin: 22px 0 10px; }
    table { width: 100%; border-collapse: collapse; font-size: 0.84rem; margin-bottom: 12px; }
    th, td { border: 1px solid #d7dce2; padding: 5px 8px; text-align: left; }
    th { background: #e2e6eb; color: #1b1f26; font-weight: 600; }
    td.num, th.num { text-align: right; font-variant-numeric: tabular-nums; }
    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
    .snap { width: 100%; border: 1px solid #aab2bd; border-radius: 4px; }
    ul.warn-list { list-style: none; display: flex; flex-direction: column; gap: 6px; font-size: 0.85rem; }
    ul.warn-list li { padding: 6px 10px; border-radius: 5px; border-left: 3px solid #4b5563; background: #edf0f3; }
    ul.warn-list li.w-ok { border-color: #15803d; background: #d4e8da; }
    ul.warn-list li.w-warn { border-color: #b45309; background: #f0e4cd; }
    ul.warn-list li.w-error { border-color: #b91c1c; background: #f2dcdc; }
    .pass { color: #15803d; font-weight: 600; }
    .fail { color: #b91c1c; font-weight: 600; }
    @media print {
        body { background: #fff; padding: 0; }
        .sheet { border: none; padding: 0; }
        .no-print { display: none !important; }
        .page-break { page-break-before: always; }
    }
</style>
</head>
<body>
<div class="sheet">
    <div class="top-bar">
        <div>
            <h1>${projectName || 'Bevel & Hypoid Gear Design Report'}</h1>
            <div class="meta">
                Gear Type: <strong>${geom.inputs.gearType.toUpperCase()}</strong> &bull;
                ISO 23509:2016 Method ${geom.inputs.method} (${geom.inputs.process.replace('_', ' ')}) &bull;
                Units: <strong>${U.isUS() ? 'US Customary' : 'SI Metric'}</strong> &bull;
                Generated: ${new Date().toLocaleString()}
            </div>
        </div>
        <button class="print-btn no-print" onclick="window.print()">Print / Save PDF</button>
    </div>

    <h2>1. Design Checks &amp; Warnings</h2>
    <ul class="warn-list">${warnHtml}</ul>

    <h2>2. ISO 23509:2016 Macrogeometry &amp; Blank Dimensions</h2>
    <table>
        <thead><tr><th>Parameter</th><th>Symbol</th><th class="num">Pinion (1)</th><th class="num">Wheel (2)</th></tr></thead>
        <tbody>
            <tr><td>Number of teeth</td><td>z</td><td class="num">${geom.inputs.z1}</td><td class="num">${geom.inputs.z2}</td></tr>
            <tr><td>Shaft angle / Hypoid offset</td><td>Σ / a</td><td class="num" colspan="2">${fA(geom.inputs.Sigma)} / ${fL(geom.inputs.a)} (Ratio u = ${geom.u.toFixed(4)})</td></tr>
            <tr><td>Pitch angle</td><td>δ</td><td class="num">${fA(geom.delta1)}</td><td class="num">${fA(geom.delta2)}</td></tr>
            <tr><td>Face angle / Root angle</td><td>δa / δf</td><td class="num">${fA(geom.delta_a1)} / ${fA(geom.delta_f1)}</td><td class="num">${fA(geom.delta_a2)} / ${fA(geom.delta_f2)}</td></tr>
            <tr><td>Mean spiral angle (hand)</td><td>βm</td><td class="num">${fA(geom.beta_m1)} (${geom.inputs.hand1})</td><td class="num">${fA(geom.beta_m2)} (${geom.inputs.hand2})</td></tr>
            <tr><td>Outer / Inner spiral angle</td><td>βe / βi</td><td class="num">${fA(geom.beta_e1)} / ${fA(geom.beta_i1)}</td><td class="num">${fA(geom.beta_e2)} / ${fA(geom.beta_i2)}</td></tr>
            <tr><td>Mean / Outer cone distance</td><td>Rm / Re</td><td class="num">${fL(geom.Rm1)} / ${fL(geom.Re1)}</td><td class="num">${fL(geom.Rm2)} / ${fL(geom.Re2)}</td></tr>
            <tr><td>Face width</td><td>b</td><td class="num">${fL(geom.b1)}</td><td class="num">${fL(geom.b2)}</td></tr>
            <tr><td>Mean pitch diameter</td><td>dm</td><td class="num">${fL(geom.dm1)}</td><td class="num">${fL(geom.dm2)}</td></tr>
            <tr><td>Outer pitch / tip / root diameter</td><td>de / dae / dfe</td><td class="num">${fL(geom.de1)} / ${fL(geom.dae1)} / ${fL(geom.dfe1)}</td><td class="num">${fL(geom.de2)} / ${fL(geom.dae2)} / ${fL(geom.dfe2)}</td></tr>
            <tr><td>Mean normal module / Outer trans. module</td><td>mmn / met2</td><td class="num" colspan="2">${U.format(geom.mmn, 'pitch', undefined, true)} / ${U.format(geom.met2, 'pitch', undefined, true)}</td></tr>
            <tr><td>Mean addendum / dedendum / depth</td><td>ham / hfm / hm</td><td class="num">${fL(geom.ham1)} / ${fL(geom.hfm1)} / ${fL(geom.hm)}</td><td class="num">${fL(geom.ham2)} / ${fL(geom.hfm2)} / ${fL(geom.hm)}</td></tr>
            <tr><td>Mean normal tooth thickness / chordal</td><td>smn / smnc</td><td class="num">${fL(geom.smn1)} / ${fL(geom.smnc1)}</td><td class="num">${fL(geom.smn2)} / ${fL(geom.smnc2)}</td></tr>
            <tr><td>Chordal addendum (caliper height)</td><td>hamc</td><td class="num">${fL(geom.hamc1)}</td><td class="num">${fL(geom.hamc2)}</td></tr>
            <tr><td>Crown to crossing point (outer / inner)</td><td>txo / txi</td><td class="num">${fL(geom.txo1)} / ${fL(geom.txi1)}</td><td class="num">${fL(geom.txo2)} / ${fL(geom.txi2)}</td></tr>
            <tr><td>Outer normal / transverse backlash</td><td>jen / jet2</td><td class="num" colspan="2">${fL(geom.jen)} / ${fL(geom.jet2)}</td></tr>
            <tr><td>Undercut check (ISO 23509:2016 Cl. 8)</td><td>xhm1</td><td class="num ${geom.undercut.pinionOk ? 'pass' : 'fail'}">${geom.undercut.pinionOk ? 'PASS' : 'UNDERCUT'}</td><td class="num ${geom.undercut.wheelOk ? 'pass' : 'fail'}">${geom.undercut.wheelOk ? 'PASS' : 'UNDERCUT'}</td></tr>
            ${geom.rootFillet ? `
            <tr><td>Cutter blade edge radius / Safe max</td><td>ρa0 / max</td><td class="num">${fL(geom.rootFillet.pinion.rho_a0)} / ${fL(geom.rootFillet.pinion.maxRadiusRecommended)}</td><td class="num">${fL(geom.rootFillet.wheel.rho_a0)} / ${fL(geom.rootFillet.wheel.maxRadiusRecommended)}</td></tr>
            <tr><td>Root fillet &amp; tip interference check</td><td>rSAP − rFf</td><td class="num ${geom.rootFillet.pinion.allOk ? 'pass' : 'fail'}">${geom.rootFillet.pinion.allOk ? 'PASS' : 'CHECK'} (${fL(geom.rootFillet.pinion.radialMargin)})</td><td class="num ${geom.rootFillet.wheel.allOk ? 'pass' : 'fail'}">${geom.rootFillet.wheel.allOk ? 'PASS' : 'CHECK'} (${fL(geom.rootFillet.wheel.radialMargin)})</td></tr>
            ` : ''}
        </tbody>
    </table>

    <h2>3. ANSI/AGMA ISO 17485:2006 Tolerances &amp; ISO/TR 22849:2011 Design</h2>
    <div class="grid-2">
        <table>
            <thead><tr><th>ISO 17485:2006 Tolerance</th><th class="num">Pinion (G${tol.pinion.grade})</th><th class="num">Wheel (G${tol.wheel.grade})</th></tr></thead>
            <tbody>
                <tr><td>Tolerance diameter dT</td><td class="num">${fL(tol.dT1)}</td><td class="num">${fL(tol.dT2)}</td></tr>
                <tr><td>Single pitch fptT</td><td class="num">${fTol(tol.pinion.fptT)}</td><td class="num">${fTol(tol.wheel.fptT)}</td></tr>
                <tr><td>Cumulative pitch FpT</td><td class="num">${fTol(tol.pinion.FpT)}</td><td class="num">${fTol(tol.wheel.FpT)}</td></tr>
                <tr><td>Runout FrT</td><td class="num">${fTol(tol.pinion.FrT)}</td><td class="num">${fTol(tol.wheel.FrT)}</td></tr>
                <tr><td>Single flank mesh fisT max</td><td class="num">${fTol(tol.pinion.fisT_max)}</td><td class="num">${fTol(tol.wheel.fisT_max)}</td></tr>
                <tr><td>Total single flank FisT</td><td class="num">${fTol(tol.pinion.FisT)}</td><td class="num">${fTol(tol.wheel.FisT)}</td></tr>
            </tbody>
        </table>
        <table>
            <thead><tr><th>ISO/TR 22849:2011 Recommendation</th><th class="num">Value</th></tr></thead>
            <tbody>
                <tr><td>Suggested outer normal backlash</td><td class="num">${fL(design.backlash.jenMin)} – ${fL(design.backlash.jenMax)}</td></tr>
                <tr><td>Backlash Δj per +0.1 mm pinion shim</td><td class="num">${fL(design.shimming.djPer01Pinion)}</td></tr>
                <tr><td>Backlash Δj per +0.1 mm wheel shim</td><td class="num">${fL(design.shimming.djPer01Wheel)}</td></tr>
                <tr><td>Axis intersection / offset tol.</td><td class="num">±${fL(design.blanks.axisPosTol)}</td></tr>
                <tr><td>Min tooth backing (Pinion / Wheel)</td><td class="num">${fL(design.blanks.minBacking1)} / ${fL(design.blanks.minBacking2)}</td></tr>
                <tr><td>Blank runout / Shaft angle tol.</td><td class="num">${fL(design.blanks.blankRunout)} / ${design.blanks.shaftAngleTol}</td></tr>
            </tbody>
        </table>
    </div>
    <div style="margin:10px 0;">${tolSvg}</div>

    <div class="page-break"></div>
    <h2>4. ISO 10300-1/2/3:2014 Load Capacity Rating (Method B1 vs Method B2)</h2>
    ${b1 && b2 ? `
    <table>
        <thead><tr><th>Rating Result</th><th class="num">Method B1 (ISO)</th><th class="num">Method B2 (AGMA)</th></tr></thead>
        <tbody>
            <tr><td>General Factors (KA / Kv / KHβ / KFβ / KHα)</td><td class="num" colspan="2">${b1.general.KA.toFixed(2)} / ${b1.general.Kv.toFixed(3)} / ${b1.general.KHbeta.toFixed(3)} / ${b1.general.KFbeta.toFixed(3)} / ${b1.general.KHalpha.toFixed(3)}</td></tr>
            <tr><td>Virtual Contact Ratios (εvα / εvβ / εvγ)</td><td class="num">${b1.virtual.eps_valpha.toFixed(3)} / ${b1.virtual.eps_vbeta.toFixed(3)} / ${b1.virtual.eps_vgamma.toFixed(3)}</td><td class="num">${b2.virtual.eps_valpha.toFixed(3)} / ${b2.virtual.eps_vbeta.toFixed(3)} / ${b2.virtual.eps_vgamma.toFixed(3)}</td></tr>
            <tr><td>Contact Stress σH</td><td class="num">${fS(b1.pitting.sigmaH)}</td><td class="num">${fS(b2.pitting.sigmaH)}</td></tr>
            <tr><td>Permissible Contact Stress σHP (Pinion / Wheel)</td><td class="num">${fS(b1.pitting.sigmaHP1)} / ${fS(b1.pitting.sigmaHP2)}</td><td class="num">${fS(b2.pitting.sigmaHP1)} / ${fS(b2.pitting.sigmaHP2)}</td></tr>
            <tr><td><strong>Pitting Safety Factor SH (Pinion / Wheel)</strong></td><td class="num"><strong>${b1.pitting.SH1.toFixed(2)} / ${b1.pitting.SH2.toFixed(2)}</strong></td><td class="num"><strong>${b2.pitting.SH1.toFixed(2)} / ${b2.pitting.SH2.toFixed(2)}</strong></td></tr>
            <tr><td>Root Bending Stress σF (Pinion / Wheel)</td><td class="num">${fS(b1.bending.sigmaF1)} / ${fS(b1.bending.sigmaF2)}</td><td class="num">${fS(b2.bending.sigmaF1)} / ${fS(b2.bending.sigmaF2)}</td></tr>
            <tr><td>Permissible Root Stress σFP (Pinion / Wheel)</td><td class="num">${fS(b1.bending.sigmaFP1)} / ${fS(b1.bending.sigmaFP2)}</td><td class="num">${fS(b2.bending.sigmaFP1)} / ${fS(b2.bending.sigmaFP2)}</td></tr>
            <tr><td><strong>Bending Safety Factor SF (Pinion / Wheel)</strong></td><td class="num"><strong>${b1.bending.SF1.toFixed(2)} / ${b1.bending.SF2.toFixed(2)}</strong></td><td class="num"><strong>${b2.bending.SF1.toFixed(2)} / ${b2.bending.SF2.toFixed(2)}</strong></td></tr>
        </tbody>
    </table>` : ''}

    ${spec ? `
    <h2>4b. Variable-Load Spectrum Lifetime (Palmgren-Miner, ${spec.binCount} bins, ${spec.totalHours.toFixed(1)} h)</h2>
    <table>
        <thead><tr><th>Failure Mode</th><th class="num">Pinion Damage U / SF / Life</th><th class="num">Wheel Damage U / SF / Life</th></tr></thead>
        <tbody>
            <tr><td>Pitting (SH)</td><td class="num">${spec.pitting1.U.toExponential(2)} / ${spec.pitting1.S.toFixed(2)} / ${Number.isFinite(spec.pitting1.lifeHours) ? spec.pitting1.lifeHours.toFixed(0) + ' h' : '∞'}</td><td class="num">${spec.pitting2.U.toExponential(2)} / ${spec.pitting2.S.toFixed(2)} / ${Number.isFinite(spec.pitting2.lifeHours) ? spec.pitting2.lifeHours.toFixed(0) + ' h' : '∞'}</td></tr>
            <tr><td>Bending (SF)</td><td class="num">${spec.bending1.U.toExponential(2)} / ${spec.bending1.S.toFixed(2)} / ${Number.isFinite(spec.bending1.lifeHours) ? spec.bending1.lifeHours.toFixed(0) + ' h' : '∞'}</td><td class="num">${spec.bending2.U.toExponential(2)} / ${spec.bending2.S.toFixed(2)} / ${Number.isFinite(spec.bending2.lifeHours) ? spec.bending2.lifeHours.toFixed(0) + ' h' : '∞'}</td></tr>
        </tbody>
    </table>` : ''}

    ${scuff ? `
    <h2>4c. ISO/TS 10300-20:2021 Scuffing Load Capacity (Flash Temperature Method)</h2>
    <table>
        <thead><tr><th>Scuffing Parameter</th><th>Symbol</th><th class="num">Value</th></tr></thead>
        <tbody>
            <tr><td>Oil / Bulk Temperature</td><td>θ_Oil / θ_M</td><td class="num">${fTemp(scuff.theta_Oil)} / ${fTemp(scuff.theta_M)}</td></tr>
            <tr><td>Max Flash Temperature / Max Contact Temperature</td><td>θ_fl,max / θ_C,max</td><td class="num">${(U.isUS() ? scuff.theta_fl_max * 1.8 : scuff.theta_fl_max).toFixed(1)} ${U.isUS() ? '°F' : 'K'} / ${fTemp(scuff.theta_C_max)} (at Y=${scuff.theta_C_max_Y_idx})</td></tr>
            <tr><td>Scuffing Test Limit / Temperature Factor / Permissible Temp</td><td>θ_S,DIN / X_T / θ_SC</td><td class="num">${fTemp(scuff.theta_SDIN)} / ${scuff.X_T.toFixed(3)} / ${fTemp(scuff.theta_SC)}</td></tr>
            <tr><td>Meshing Power Loss / Mean Friction Coefficient</td><td>P_VZP / μ_m</td><td class="num">${fP(scuff.P_VZP)} / ${scuff.mu_m.toFixed(4)}</td></tr>
            <tr><td>Influence Factors (X_S / X_CA / X_L / X_W / X_E / X_Q)</td><td>—</td><td class="num">${scuff.X_S.toFixed(2)} / ${scuff.X_CA.toFixed(2)} / ${scuff.X_L.toFixed(2)} / ${scuff.X_W.toFixed(2)} / ${scuff.X_E.toFixed(2)} / ${scuff.X_Q.toFixed(2)}</td></tr>
            <tr><td><strong>Minimum Scuffing Safety Factor</strong></td><td><strong>S_S,min</strong></td><td class="num ${scuff.S_S >= 1.5 ? 'pass' : (scuff.S_S < 1.0 ? 'fail' : '')}"><strong>${scuff.S_S.toFixed(2)}</strong> (at Y=${scuff.S_S_Y_idx})</td></tr>
        </tbody>
    </table>
    <div style="margin:10px 0;">${scuffSvg}</div>` : ''}

    <h2>5. 3D Mesh Forces (ISO 23509:2016 Annex D) &amp; Efficiency (ISO/TR 22849:2011 Cl. 6)</h2>
    <div class="grid-2">
        <table>
            <thead><tr><th>Force Component (${forces.loadedFlank})</th><th class="num">Pinion</th><th class="num">Wheel</th></tr></thead>
            <tbody>
                <tr><td>Torque T</td><td class="num">${fT(forces.T1)}</td><td class="num">${fT(forces.T2)}</td></tr>
                <tr><td>Tangential Fmt</td><td class="num">${fF(forces.Fmt1)}</td><td class="num">${fF(forces.Fmt2)}</td></tr>
                <tr><td>Axial Fax (+ away from apex)</td><td class="num">${fF(forces.Fax1)}</td><td class="num">${fF(forces.Fax2)}</td></tr>
                <tr><td>Radial Frad (+ separating)</td><td class="num">${fF(forces.Frad1)}</td><td class="num">${fF(forces.Frad2)}</td></tr>
                <tr><td>Resultant Fres</td><td class="num">${fF(forces.Fres1)}</td><td class="num">${fF(forces.Fres2)}</td></tr>
            </tbody>
        </table>
        <table>
            <thead><tr><th>Efficiency &amp; Lubrication</th><th class="num">Value</th></tr></thead>
            <tbody>
                <tr><td>Input / Output Power</td><td class="num">${fP(efficiency.P_in)} / ${fP(efficiency.P_out)}</td></tr>
                <tr><td>Total Mesh Efficiency ηff</td><td class="num"><strong>${efficiency.eta_ff.toFixed(2)} %</strong></td></tr>
                <tr><td>Profile / Hypoid / Churning η</td><td class="num">${efficiency.eta_ffp.toFixed(2)}% / ${efficiency.eta_ffl.toFixed(2)}% / ${efficiency.eta_ffc.toFixed(2)}%</td></tr>
                <tr><td>Friction Coeff μm / Pitch Vel vet2</td><td class="num">${efficiency.mu_m.toFixed(4)} / ${U.format(efficiency.vet2, 'velocity', undefined, true)}</td></tr>
                <tr><td>Recommended Oil Viscosity νK (40°C)</td><td class="num">${efficiency.nuK40.toFixed(1)} cSt</td></tr>
                <tr><td>Min Oil Flow / Method</td><td class="num">${U.format(efficiency.minOilFlowLpm, 'flow', undefined, true)} (${efficiency.lubeMethod})</td></tr>
            </tbody>
        </table>
    </div>

    <h2>6. 2D Engineering Views</h2>
    <div class="grid-2">
        <img class="snap" src="${axialUrl}" alt="Axial Cross-Section">
        <img class="snap" src="${meshUrl}" alt="Virtual Cylindrical Tooth Mesh">
    </div>
</div>
</body>
</html>`;

        const win = window.open('', '_blank');
        if (!win) {
            alert('Report popup was blocked by your browser.');
            return;
        }
        win.document.open();
        win.document.write(html);
        win.document.close();
    }

    const ReportGenerator = { generateReport };
    if (typeof module !== 'undefined' && module.exports) module.exports = ReportGenerator;
    root.ReportGenerator = ReportGenerator;
})(typeof window !== 'undefined' ? window : globalThis);
