import { Link } from 'react-router-dom';
export function Agreement({ checked, onChange, form }: { checked: boolean; onChange: (value: boolean) => void; form?: string }) {
 return <label className="join-agreement"><input type="checkbox" required form={form} checked={checked} onChange={e=>onChange(e.target.checked)}/><span>By joining you agree to our <Link to="/privacy-policy" target="_blank" rel="noopener noreferrer"><strong>Privacy Policy</strong></Link> and <Link to="/terms-of-service" target="_blank" rel="noopener noreferrer"><strong>Terms of Service</strong></Link>.</span></label>;
}
