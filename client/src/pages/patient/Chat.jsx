import { useTranslation } from 'react-i18next';
import { FiMessageCircle, FiSend, FiPaperclip } from 'react-icons/fi';

// TODO: Integrate chat SDK here (e.g., Stream Chat, Socket.io, or similar)
// This is a PLACEHOLDER UI shell — no backend chat functionality yet

const Chat = () => {
  const { t } = useTranslation();

  return (
    <div className="flex h-[calc(100vh-200px)] card overflow-hidden">
      {/* Left Panel: Active Chats */}
      <div className="w-[280px] border-r border-[var(--color-border)] dark:border-[var(--color-dark-border)] flex flex-col">
        <div className="p-4 border-b border-[var(--color-border)] dark:border-[var(--color-dark-border)]">
          <h3 className="font-semibold text-sm text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]">Active Chats</h3>
        </div>
        <div className="flex-1 flex items-center justify-center p-4">
          {/* TODO: Integrate chat SDK here */}
          <div className="text-center">
            <FiMessageCircle className="w-12 h-12 text-[var(--color-text-secondary)] mx-auto mb-3 opacity-30" />
            <p className="text-sm text-[var(--color-text-secondary)]">Chat integration coming soon</p>
          </div>
        </div>
      </div>

      {/* Right Panel: Chat Window */}
      <div className="flex-1 flex flex-col">
        {/* Chat Header */}
        <div className="p-4 border-b border-[var(--color-border)] dark:border-[var(--color-dark-border)] flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[var(--color-primary-light)] dark:bg-[var(--color-dark-primary-light)] flex items-center justify-center">
            <FiMessageCircle className="w-5 h-5 text-[var(--color-primary)]" />
          </div>
          <div>
            <p className="font-medium text-sm text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]">Doctor Chat</p>
            <p className="text-[10px] text-[var(--color-text-secondary)]">
              {/* TODO: Show doctor online status */}
              Placeholder
            </p>
          </div>
        </div>

        {/* Chat Messages Area */}
        <div className="flex-1 flex items-center justify-center p-8 bg-[var(--color-bg)] dark:bg-[var(--color-dark-bg)]">
          {/* TODO: Integrate chat SDK here */}
          <div className="text-center">
            <FiMessageCircle className="w-16 h-16 text-[var(--color-text-secondary)] mx-auto mb-4 opacity-20" />
            <h3 className="text-lg font-semibold text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] mb-2">Chat Placeholder</h3>
            <p className="text-sm text-[var(--color-text-secondary)] max-w-sm">
              This chat interface will be connected to a real-time chat SDK in a future update.
              The UI shell is ready for integration.
            </p>
          </div>
        </div>

        {/* Chat Input */}
        <div className="p-4 border-t border-[var(--color-border)] dark:border-[var(--color-dark-border)]">
          <div className="flex items-center gap-2">
            <button className="p-2 rounded-lg hover:bg-[var(--color-primary-light)] dark:hover:bg-[var(--color-dark-primary-light)]">
              <FiPaperclip className="w-5 h-5 text-[var(--color-text-secondary)]" />
            </button>
            <input
              type="text" placeholder="Type a message..." disabled
              className="flex-1 px-4 py-2.5 rounded-xl border border-[var(--color-border)] dark:border-[var(--color-dark-border)] bg-white dark:bg-[var(--color-dark-bg)] text-sm outline-none opacity-50"
            />
            <button disabled className="p-2.5 rounded-xl bg-[var(--color-primary)] text-white opacity-50">
              <FiSend className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Chat;
