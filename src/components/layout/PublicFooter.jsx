import { Heart } from 'lucide-react';
import './PublicLayout.css';

const GITHUB_USERNAME = 'imranonweb';
const GITHUB_PROFILE_URL = `https://github.com/${GITHUB_USERNAME}/`;
const GITHUB_AVATAR_URL = 'https://avatars.githubusercontent.com/u/138112368?v=4&s=80';
const GITHUB_AVATAR_FALLBACK = `https://github.com/${GITHUB_USERNAME}.png?size=80`;

export function PublicFooter() {
  return (
    <footer className="public-footer">
      <p className="footer-credit">
        <span>Made with</span>
        <Heart className="footer-heart" size={16} fill="currentColor" aria-label="love" role="img" />
        <span>by</span>
        <a
          href={GITHUB_PROFILE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="footer-credit-link"
          aria-label={`GitHub profile of ${GITHUB_USERNAME}`}
          title={`${GITHUB_USERNAME} on GitHub`}
        >
          <img
            src={GITHUB_AVATAR_URL}
            alt={GITHUB_USERNAME}
            className="footer-credit-avatar"
            width="30"
            height="30"
            loading="lazy"
            onError={(e) => {
              if (e.currentTarget.src !== GITHUB_AVATAR_FALLBACK) {
                e.currentTarget.src = GITHUB_AVATAR_FALLBACK;
              }
            }}
          />
        </a>
      </p>
    </footer>
  );
}
