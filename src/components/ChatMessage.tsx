import BrandImage from './BrandImage';
import { PRODUCT_NAME, type Branding } from '../lib/branding';
import type { Message } from '../types';

interface Props {
  message: Message;
  branding: Branding;
}

export default function ChatMessage({ message, branding }: Props) {
  const isModelMessage = message.role === 'model';

  return (
    <div className={`msg msg--${message.role}`}>
      <div className="msg__identity">
        {isModelMessage && (
          <BrandImage
            src={branding.chatbot.face || branding.chatbot.avatar}
            alt={`${branding.organizationName} chatbot`}
            fallback="CB"
            className="msg__avatar"
          />
        )}
        <span className="msg__who">{isModelMessage ? PRODUCT_NAME : 'You'}</span>
      </div>
      <div className="msg__bubble">{message.text}</div>
    </div>
  );
}
