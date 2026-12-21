const PHONE = "17432651055";
const MSG = encodeURIComponent("Hi! I have a question about your products.");

export default function ChatButton() {
  return (
    <a
      className="chat-fab"
      href={`https://wa.me/${PHONE}?text=${MSG}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp"
    >
      <strong>Chat with us</strong>
      <span>Online now</span>
    </a>
  );
}