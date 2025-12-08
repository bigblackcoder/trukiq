export default function Footer() {
  return (
    <footer className="bg-gray-50 border-t border-gray-200 py-8 px-6">
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between">
        {/* Logo Section */}
        <div className="flex items-center mb-4 md:mb-0">
          <img
            src="https://ucarecdn.com/2a5060b5-8e8f-4c51-8fa3-723daa3f457d/-/format/auto/"
            alt="TrukIQ Logo"
            className="w-12 h-12"
          />
        </div>

        {/* Links Section */}
        <div className="flex flex-col sm:flex-row items-center space-y-2 sm:space-y-0 sm:space-x-8 text-sm text-gray-600">
          <a href="/" className="hover:text-blue-600 transition-colors">
            Dashboard
          </a>
          <a href="/fleet" className="hover:text-blue-600 transition-colors">
            Fleet Management
          </a>
          <a
            href="/weight-calculator"
            className="hover:text-blue-600 transition-colors"
          >
            Weight Calculator
          </a>
          <span className="text-gray-400">© {new Date().getFullYear()} TrukIQ</span>
        </div>
      </div>
    </footer>
  );
}
