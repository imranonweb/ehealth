import { useState, useEffect } from 'react';

// Verified contributors fallback in case GitHub unauthenticated API rate limits (HTTP 403) or offline
const FALLBACK_CONTRIBUTORS = [
  {
    login: 'imranonweb',
    id: 138112368,
    avatar_url: 'https://avatars.githubusercontent.com/u/138112368?v=4',
    html_url: 'https://github.com/imranonweb',
  },
  {
    login: 'hello-mashuk',
    id: 179990794,
    avatar_url: 'https://avatars.githubusercontent.com/u/179990794?v=4',
    html_url: 'https://github.com/hello-mashuk',
  },
];

const GITHUB_REPO = 'imranonweb/ehealth';
const CACHE_KEY = `github_contributors_${GITHUB_REPO}`;

export function FooterContributors() {
  const [contributors, setContributors] = useState(() => {
    try {
      const cached = sessionStorage.getItem(CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // Ignore storage read errors
    }
    return FALLBACK_CONTRIBUTORS;
  });

  const [failedAvatars, setFailedAvatars] = useState(new Set());

  useEffect(() => {
    let isMounted = true;

    async function fetchContributors() {
      try {
        const res = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/contributors`);
        if (!res.ok) {
          // If GitHub rate limits (HTTP 403) or errors, keep current fallback/cache gracefully
          return;
        }

        const data = await res.json();
        if (!Array.isArray(data) || data.length === 0) return;

        // Filter bots and deduplicate contributors
        const seen = new Set();
        const validContributors = [];

        for (const item of data) {
          if (!item || !item.login) continue;
          if (item.type === 'Bot' || item.login.endsWith('[bot]')) continue;

          const loginLower = item.login.toLowerCase();
          if (seen.has(loginLower)) continue;
          seen.add(loginLower);

          validContributors.push({
            id: item.id || item.login,
            login: item.login,
            avatar_url: item.avatar_url,
            html_url: item.html_url || `https://github.com/${item.login}`,
          });
        }

        if (isMounted && validContributors.length > 0) {
          setContributors(validContributors);
          try {
            sessionStorage.setItem(CACHE_KEY, JSON.stringify(validContributors));
          } catch {
            // Ignore storage write errors
          }
        }
      } catch (err) {
        console.warn('Could not fetch GitHub contributors dynamically:', err);
      }
    }

    fetchContributors();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleImageError = (id) => {
    setFailedAvatars((prev) => new Set(prev).add(id));
  };

  const visibleContributors = contributors.filter((c) => !failedAvatars.has(c.id));

  // If no contributors are available or all avatars failed, gracefully hide the section
  if (visibleContributors.length === 0) {
    return null;
  }

  return (
    <div className="footer-contributors-wrapper">
      <div className="container footer-contributors">
        <p className="footer-contributors-text">
          <strong>Built with <span className="footer-heart" role="img" aria-label="love">❤️</span> by</strong>
        </p>
        <div className="footer-contributors-list" role="list" aria-label="GitHub contributors">
          {visibleContributors.map((contributor) => (
            <div key={contributor.id} className="contributor-item" role="listitem">
              <a
                href={contributor.html_url}
                target="_blank"
                rel="noopener noreferrer"
                className="contributor-avatar-link"
                aria-label={`GitHub profile of ${contributor.login}`}
              >
                <img
                  src={contributor.avatar_url}
                  alt={contributor.login}
                  className="contributor-avatar-img"
                  width="36"
                  height="36"
                  loading="lazy"
                  onError={() => handleImageError(contributor.id)}
                />
                <span className="contributor-tooltip" role="tooltip">
                  @{contributor.login}
                </span>
              </a>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
