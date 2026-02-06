const fs = require('fs');
const filePath = 'src/app/developer/dashboard/page.tsx';
let content = fs.readFileSync(filePath, 'utf8');

const target = `{log.event === 'Repository Edit' && (
                                                                                         <div className="space-y-3">
                                                                                             {details.changes && (
                                                                                                 <p className="text-[10px] text-gray-500 font-mono italic border-b border-gray-100 pb-2 mb-2">{details.changes}</p>
                                                                                             )}`;

// Look for a substring of it if exact match fails
const searchStr = "log.event === 'Repository Edit' && (";
const index = content.indexOf(searchStr);

if (index !== -1) {
    console.log('Found block at index', index);
    const endOfPara = content.indexOf(')}', index);
    if (endOfPara !== -1) {
        // Find the specific paragraph line
        const paraStr = '<p className="text-[10px] text-gray-500 font-mono italic border-b border-gray-100 pb-2 mb-2">{details.changes}</p>';
        const paraIndex = content.indexOf(paraStr, index);
        if (paraIndex !== -1) {
            const insertionPoint = content.indexOf(')}', paraIndex) + 2;
            const indent = "                                                                                             "; // 93 spaces based on observation

            const addition = `\n\n${indent}{/* JAMPS Store Metadata Changes */}\n${indent}{details.newCustomName && (\n${indent}    <div className="flex items-center gap-2 text-[10px] font-mono border-t border-white/5 pt-1 mt-1">\n${indent}        <span className="text-orange-400/70 w-16 text-right font-bold uppercase tracking-wider">Display:</span>\n${indent}        <span className="text-red-400/50 line-through">{details.oldCustomName || 'None'}</span>\n${indent}        <span className="text-gray-500">→</span>\n${indent}        <span className="text-orange-400 font-bold">{details.newCustomName}</span>\n${indent}    </div>\n${indent})}\n${indent}{details.newAdditionalInfo && (\n${indent}    <div className="flex items-start gap-2 text-[10px] font-mono">\n${indent}        <span className="text-orange-400/70 w-16 text-right font-bold uppercase tracking-wider shrink-0">Info:</span>\n${indent}        <div className="flex-1">\n${indent}            <div className="text-red-400/40 line-through decoration-red-400/30 mb-0.5">{details.oldAdditionalInfo ? (details.oldAdditionalInfo.substring(0, 40) + '...') : 'None'}</div>\n${indent}            <div className="text-orange-400/90 font-medium">{details.newAdditionalInfo}</div>\n${indent}        </div>\n${indent}    </div>\n${indent})}`;

            const newContent = content.slice(0, insertionPoint) + addition + content.slice(insertionPoint);
            fs.writeFileSync(filePath, newContent);
            console.log('Successfully updated file.');
        } else {
            console.log('Could not find paragraph pattern.');
        }
    }
} else {
    console.log('Could not find Repository Edit block.');
}
