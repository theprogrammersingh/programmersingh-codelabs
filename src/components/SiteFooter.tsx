import { CODELABS_REPO_URL, GITHUB_HANDLE, GITHUB_PROFILE_URL, SITE_REPO_URL } from '../lib/site'
import './SiteFooter.scss'

const YEAR = new Date().getFullYear()

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="site-footer__cols">
          <section aria-labelledby="footer-contact">
            <h2 id="footer-contact" className="site-footer__title">
              contact
            </h2>
            <address>
              <ul className="site-footer__list">
                <li>
                  <a href={GITHUB_PROFILE_URL}>@{GITHUB_HANDLE}</a> <span>GitHub</span>
                </li>
                <li>
                  <a href={`${CODELABS_REPO_URL}/issues`}>issues</a> <span>bugs, typos, broken steps</span>
                </li>
              </ul>
            </address>
          </section>
          <section aria-labelledby="footer-source">
            <h2 id="footer-source" className="site-footer__title">
              source
            </h2>
            <ul className="site-footer__list">
              <li>
                <a href={CODELABS_REPO_URL}>codelabs</a> <span>the markdown behind every lab</span>
              </li>
              <li>
                <a href={SITE_REPO_URL}>this site</a> <span>React, built on every content change</span>
              </li>
            </ul>
          </section>
        </div>
        <p className="site-footer__copy">
          © {YEAR} Simar Preet Singh. Code samples are free to copy.
        </p>
      </div>
    </footer>
  )
}
