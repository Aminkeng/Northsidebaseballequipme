import { Link } from "react-router-dom";

const questions = [
  {
    question: "How do I choose the right baseball bat?",
    answer:
      "Check your league's bat certification rules first, then compare length, weight, material, and swing feel. Ask your coach or league administrator if you are unsure which standards apply.",
  },
  {
    question: "Where do you ship?",
    answer:
      "Available destinations and shipping options are confirmed when we respond to your order inquiry.",
  },
  {
    question: "How much does shipping cost?",
    answer:
      "Shipping depends on the destination and the size and weight of the equipment. We confirm any shipping charges before an order is finalized.",
  },
  {
    question: "When will my order arrive?",
    answer:
      "Delivery estimates depend on your location and selected carrier. We share tracking details after dispatch.",
  },
  {
    question: "How should I choose a baseball glove?",
    answer:
      "Choose a glove based on your position, hand orientation, and preferred pocket style. Check the listed size and fit details before ordering.",
  },
  {
    question: "How can I track my parcel?",
    answer:
      "Use the tracking details sent with your dispatch confirmation. Carrier scans can take time to update after the parcel is first handed over.",
  },
  {
    question: "Can I change or cancel an order?",
    answer:
      "Contact us as soon as possible with your order number. We can help if the order has not yet entered processing or been shipped, but changes cannot be guaranteed.",
  },
  {
    question: "What should I do if an item arrives damaged?",
    answer:
      "Contact support promptly with your order number and clear photos of the item and outer packaging so we can review the issue.",
  },
];

export default function FAQ() {
  return (
    <section className="wrap sec page faq-page">
      <div className="page-intro">
        <span className="eyebrow">Help center</span>
        <h1>Frequently asked questions</h1>
        <p>Quick answers about orders, products, and delivery.</p>
      </div>

      <div className="faq-list">
        {questions.map(({ question, answer }) => (
          <details className="faq-item" key={question}>
            <summary>{question}</summary>
            <p>{answer}</p>
          </details>
        ))}
      </div>

      <div className="faq-contact">
        <div>
          <h2>Still have a question?</h2>
          <p>Our support team can help with your order or product enquiry.</p>
        </div>
        <Link to="/contact" className="btn small">Contact us</Link>
      </div>
    </section>
  );
}
