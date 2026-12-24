import { BackLink } from '../../../Components/common/BackLink';
import { Agreement } from '../../landing/Agreement';
import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Button } from '../../../Components/ui/Button';
import { Field, Input, PasswordField } from '../../../Components/ui/Fields';
import { Notice } from '../../../Components/ui/Feedback';
import { useAuthForm } from '../hooks/useAuthForm';
import { GoogleMark } from '../../landing/LandingPage';
export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
 const [agreed,setAgreed]=useState(false);const login=mode==='login';const form=useAuthForm();const {state}=useLocation();
 const {setEmail}=form;
 useEffect(()=>{if(typeof state?.email==='string')setEmail(state.email);},[state,setEmail]);
 const locked = !login && !agreed;
 return <main className="auth-page"><div className={'auth-card '+(login?'auth-login':'')}><form onSubmit={e=>{if(login)void form.handleEmailLogin(e);else if(agreed)void form.handleRegister(e);else e.preventDefault();}}><BackLink /><h1>{login?'Welcome back':'Create account'}</h1><p className="auth-subtitle">{login?'Sign in to your account':'Sign up to get started'}</p><Notice success={form.statusType==='success'}>{form.statusMessage}</Notice>
 {!login&&<Field label="Full name"><Input placeholder="Enter your full name" autoComplete="name" required value={form.fullName} onChange={e=>form.setFullName(e.target.value)}/></Field>}
 <Field label="Email address"><Input placeholder="Enter your email address" type="email" autoComplete="email" required value={form.email} onChange={e=>form.setEmail(e.target.value)}/></Field>
 <PasswordField label="Password" placeholder="Password" autoComplete={login?'current-password':'new-password'} value={form.password} onChange={e=>form.setPassword(e.target.value)}/>
 {!login&&<PasswordField label="Confirm password" placeholder="Confirm password" autoComplete="new-password" value={form.confirmPassword} onChange={e=>form.setConfirmPassword(e.target.value)}/>}
 {!login&&<Agreement checked={agreed} onChange={setAgreed}/>}
 <Button className="auth-submit" type="submit" disabled={form.loading || locked}>{form.loading?'Please wait...':login?'Sign in':'Sign up'}</Button>
 <div className="public-divider">or {login?'sign in':'sign up'} with</div>
 <button className="public-google" type="button" disabled={form.loading} onClick={()=>{void form.handleGoogleAuth();}}><GoogleMark/> Google</button>
 <p className="auth-switch">{login?'New to Nurseon?':'Already have an account?'} <Link to={login?'/register':'/login'}>{login?'Sign up':'Sign in'}</Link></p>
 </form></div></main>;
}
