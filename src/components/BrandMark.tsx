import { Link } from 'react-router'
import './BrandMark.scss'

export default function BrandMark() {
  return (
    <Link to="/" className="brand" aria-label="programmersingh codelabs, home">
      <span className="brand__prompt" aria-hidden="true">~/</span>
      <span aria-hidden="true">programmersingh-codelabs</span>
    </Link>
  )
}
