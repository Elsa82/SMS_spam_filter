import React, { useState, useCallback, useEffect } from 'react';
import { MessageSquare, Shield, AlertTriangle, CheckCircle, Share2 } from 'lucide-react';

// Simple spam detection patterns
const spamPatterns = [
  /\b(free|win|winner|won)\b/i,
  /\b(cash|money|prize|offer)\b/i,
  /\b(urgent|act now|limited time)\b/i,
  /\$([\d,]+)/,
  /\b(lottery|casino|bet)\b/i,
  /\b(click here|subscribe|unsubscribe)\b/i,
  /![!?]{2,}/,
  /\b(guarantee|guaranteed|promise)\b/i,
];

function calculateSpamScore(text: string): number {
  let score = 0;
  
  // Check for spam patterns
  spamPatterns.forEach(pattern => {
    if (pattern.test(text)) {
      score += 1;
    }
  });

  // Check for ALL CAPS words
  const words = text.split(' ');
  const capsWords = words.filter(word => word.length > 3 && word === word.toUpperCase());
  score += capsWords.length * 0.5;

  // Check for unusual symbol repetition
  const symbolCount = (text.match(/[!$@#%^&*()]/g) || []).length;
  score += symbolCount * 0.3;

  return score;
}

interface Message {
  id: number;
  text: string;
  isSpam: boolean;
  score: number;
}

function App() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [threshold, setThreshold] = useState(2.0);
  const [isInstallable, setIsInstallable] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  useEffect(() => {
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setIsInstallable(true);
    });
  }, []);

  const handleInstall = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setIsInstallable(false);
      }
      setDeferredPrompt(null);
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'SMS Spam Filter',
          text: 'Check out this SMS Spam Filter app!',
          url: window.location.href,
        });
      } catch (error) {
        console.log('Error sharing:', error);
      }
    }
  };

  const handleSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    const score = calculateSpamScore(newMessage);
    const message: Message = {
      id: Date.now(),
      text: newMessage,
      isSpam: score >= threshold,
      score: score
    };

    setMessages(prev => [message, ...prev]);
    setNewMessage('');
  }, [newMessage, threshold]);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto p-6">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center space-x-3">
            <Shield className="w-8 h-8 text-blue-600" />
            <h1 className="text-3xl font-bold text-gray-900">SMS Spam Filter</h1>
          </div>
          <div className="flex space-x-2">
            {isInstallable && (
              <button
                onClick={handleInstall}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
              >
                Install App
              </button>
            )}
            <button
              onClick={handleShare}
              className="bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition-colors flex items-center space-x-2"
            >
              <Share2 className="w-4 h-4" />
              <span>Share</span>
            </button>
          </div>
        </div>

        {/* Input Form */}
        <form onSubmit={handleSubmit} className="mb-8">
          <div className="flex flex-col space-y-4">
            <div className="flex flex-col space-y-2">
              <label htmlFor="message" className="text-sm font-medium text-gray-700">
                Enter a message to test
              </label>
              <textarea
                id="message"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                className="p-3 border border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                rows={3}
                placeholder="Type or paste a message here..."
              />
            </div>
            
            <div className="flex flex-col space-y-2">
              <label htmlFor="threshold" className="text-sm font-medium text-gray-700">
                Spam Threshold: {threshold.toFixed(1)}
              </label>
              <input
                type="range"
                id="threshold"
                min="0"
                max="5"
                step="0.1"
                value={threshold}
                onChange={(e) => setThreshold(Number(e.target.value))}
                className="w-full"
              />
            </div>

            <button
              type="submit"
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors w-full sm:w-auto"
            >
              Analyze Message
            </button>
          </div>
        </form>

        {/* Messages List */}
        <div className="space-y-4">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`p-4 rounded-lg border ${
                message.isSpam
                  ? 'bg-red-50 border-red-200'
                  : 'bg-green-50 border-green-200'
              }`}
            >
              <div className="flex items-start space-x-3">
                <div className="flex-shrink-0">
                  {message.isSpam ? (
                    <AlertTriangle className="w-6 h-6 text-red-500" />
                  ) : (
                    <CheckCircle className="w-6 h-6 text-green-500" />
                  )}
                </div>
                <div className="flex-1">
                  <p className="text-gray-800">{message.text}</p>
                  <p className="text-sm mt-2">
                    <span className="font-medium">Spam Score:</span>{' '}
                    <span className={message.isSpam ? 'text-red-600' : 'text-green-600'}>
                      {message.score.toFixed(2)}
                    </span>
                  </p>
                </div>
              </div>
            </div>
          ))}

          {messages.length === 0 && (
            <div className="text-center py-8">
              <MessageSquare className="w-12 h-12 text-gray-400 mx-auto mb-3" />
              <p className="text-gray-500">No messages analyzed yet. Start by entering a message above.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;