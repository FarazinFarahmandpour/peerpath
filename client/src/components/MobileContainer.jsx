export default function MobileContainer({ children, wide = false }) {
    return (
        <div className="min-h-screen bg-gray-100 flex justify-center">
            <div
                className={`w-full ${
                    wide ? "max-w-5xl" : "max-w-md"
                } min-h-screen bg-bgLight shadow-lg flex flex-col relative overflow-x-hidden`}
            >
                {children}
            </div>
        </div>
    );
}
