import { Check, Download } from "lucide-react";

// The dark receipt from Figma. "details" is a list of [label, value].
export default function ReceiptCard({ title, subtitle, amountLabel, amount, details }) {
    return (
        <section
            className="relative mt-8 bg-receipt text-white rounded-t-2xl px-5 pt-12 pb-8"
            style={{ printColorAdjust: "exact", WebkitPrintColorAdjust: "exact" }}
        >
            <div className="absolute -top-7 left-1/2 -translate-x-1/2 w-14 h-14 rounded-full bg-receipt flex items-center justify-center">
                <div className="w-8 h-8 rounded-full bg-emerald-400 flex items-center justify-center">
                    <Check className="w-5 h-5 text-receipt" strokeWidth={3} />
                </div>
            </div>

            <h1 className="text-xl font-bold text-center">{title}</h1>
            <p className="mt-1 text-sm text-gray-300 text-center">{subtitle}</p>

            <div className="my-5 border-t border-gray-600" />

            <p className="text-sm text-gray-300 text-center">{amountLabel}</p>
            <p className="mt-1 text-3xl font-bold text-center">{amount}</p>

            <dl className="mt-6 grid grid-cols-2 gap-3">
                {details.map(([label, value]) => (
                    <div key={label} className="border border-gray-600 rounded-lg p-3 min-w-0">
                        <dt className="text-xs text-gray-300">{label}</dt>
                        <dd className="mt-1 text-sm font-semibold break-words">{value}</dd>
                    </div>
                ))}
            </dl>

            <button
                onClick={() => window.print()}
                className="mt-5 mx-auto flex items-center gap-2 text-sm text-gray-200 hover:text-white print:hidden"
            >
                <Download className="w-4 h-4" /> Get PDF Receipt
            </button>

            {/* Torn paper edge */}
            <div
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-2"
                style={{
                    background: "radial-gradient(circle at 10px 10px, #F9F9FC 8px, transparent 8.5px) 0 0 / 20px 20px repeat-x",
                }}
            />
        </section>
    );
}
