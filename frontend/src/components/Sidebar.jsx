import { useState } from 'react';

// Simple inline SVG icon components (filled style) to avoid extra deps
const IconHome = ({ className = 'w-5 h-5' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className={className}>
    <path d="M11.47 3.84a.75.75 0 0 1 1.06 0l7 6.86a.75.75 0 0 1-1.03 1.09L18 10.46V18a1 1 0 0 1-1 1h-3v-4H10v4H7a1 1 0 0 1-1-1v-7.54l-.5.47a.75.75 0 1 1-1.03-1.09l7-6.86Z" />
  </svg>
);

const IconBookmark = ({ className = 'w-5 h-5' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className={className}>
    <path d="M6 3a2 2 0 0 0-2 2v16l8-3.5L20 21V5a2 2 0 0 0-2-2H6Z" />
  </svg>
);

const IconClipboard = ({ className = 'w-5 h-5' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className={className}>
    <path d="M9 2.75A1.75 1.75 0 0 0 7.25 4.5V6H6a2 2 0 0 0-2 2v10.5A2.5 2.5 0 0 0 6.5 21h11a2.5 2.5 0 0 0 2.5-2.5V8a2 2 0 0 0-2-2h-1.25V4.5A1.75 1.75 0 0 0 15 2.75H9Zm0 1.5h6a.25.25 0 0 1 .25.25V6h-6.5V4.5A.25.25 0 0 1 9 4.25ZM8 11.25a.75.75 0 0 1 .75-.75h6.5a.75.75 0 0 1 0 1.5h-6.5A.75.75 0 0 1 8 11.25Zm.75 3.25a.75.75 0 0 0 0 1.5h6.5a.75.75 0 0 0 0-1.5h-6.5Z" />
  </svg>
);

const IconUser = ({ className = 'w-5 h-5' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className={className}>
    <path d="M12 13.25a5.25 5.25 0 1 0-5.25-5.25A5.25 5.25 0 0 0 12 13.25ZM4.5 20.5a7.5 7.5 0 0 1 15 0v.25a.75.75 0 0 1-.75.75h-13.5a.75.75 0 0 1-.75-.75Z" />
  </svg>
);

const IconSearch = ({ className = 'w-5 h-5' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" className={className}>
    <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.5" />
    <path d="m20 20-3-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

const IconCrown = ({ className = 'w-4 h-4' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className={className}>
    <path d="M3 8.5 7.5 12 12 6.5 16.5 12 21 8.5V19a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8.5Z" />
  </svg>
);

function Sidebar() {
  const [chats] = useState(['New chat', 'New chat']);

  return (
    <div className="w-[280px] h-screen flex flex-col p-3.5 box-border font-sans border-r border-gray-200" style={{ backgroundColor: '#fff9f8' }}>
      {/* Logo Section */}
      <div className="flex items-center gap-2 mb-3.5">
        <img src="/logo1.png" alt="Abby" className="w-10 h-10 rounded-full" />
        <span className="text-[24px] font-bold text-black font-serif">Abby</span>
      </div>
      {/* Full-width separator under logo */}
      <div className="h-px bg-gray-200 -mx-3.5 my-3.5" />

      {/* Navigation Menu */}
      <nav className="flex flex-col gap-1 py-1">
        <div className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg cursor-pointer hover:bg-white transition-colors">
          <IconHome className="w-5 h-5 text-gray-700" />
          <span className="text-base font-medium text-gray-900 flex-1">Home</span>
        </div>
        
        <div className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg cursor-pointer hover:bg-white transition-colors relative">
          <IconBookmark className="w-5 h-5 text-gray-700" />
          <span className="text-base font-medium text-gray-900 flex-1">Bookmarks</span>
          <span className="flex items-center gap-1 bg-abby-gold px-2 py-0.5 rounded-lg text-[11px] font-semibold text-white">
            <IconCrown className="w-4 h-4 text-white" />
            <span className="tracking-wide">PRO</span>
          </span>
        </div>
        
        <div className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg cursor-pointer hover:bg-white transition-colors">
          <IconClipboard className="w-5 h-5 text-gray-700" />
          <span className="text-base font-medium text-gray-900 flex-1">Crisis</span>
        </div>
        
        <div className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg cursor-pointer hover:bg-white transition-colors">
          <IconUser className="w-5 h-5 text-gray-700" />
          <span className="text-base font-medium text-gray-900 flex-1">Profile</span>
        </div>
      </nav>

      {/* Separator before the action button */}
      <div className="h-px bg-gray-200 -mx-3.5 my-3.5" />

      {/* New Chat Button */}
      <button className="w-full bg-abby-dark text-white border-none rounded-xl px-3.5 py-2.5 text-sm font-semibold cursor-pointer inline-flex items-center justify-center gap-2 mb-3.5 hover:bg-gray-800 transition-colors">
        <span className="text-lg leading-none">＋</span>
        <span>New Chat</span>
      </button>

      {/* Chats Section */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="flex items-center justify-between mb-2.5 px-1">
          <span className="text-base font-semibold text-gray-500">Chats</span>
          <IconSearch className="w-5 h-5 text-gray-600" />
        </div>
        
        <div className="flex flex-col gap-1 overflow-y-auto">
          {chats.map((chat, index) => (
            <div 
              key={index} 
              className="px-2.5 py-2 rounded-lg text-sm text-gray-900 cursor-pointer bg-white hover:bg-gray-50 transition-colors"
            >
              {chat}
            </div>
          ))}
        </div>
      </div>

      {/* Upgrade Button */}
      <button className="self-center bg-abby-dark text-white border-none rounded-xl px-3.5 py-2.5 text-sm font-semibold cursor-pointer inline-flex items-center justify-center gap-2 mt-3 hover:bg-gray-800 transition-colors">
        <IconCrown className="w-4 h-4 text-white" />
        <span>Upgrade to PRO</span>
      </button>
    </div>
  );
}

export default Sidebar;
