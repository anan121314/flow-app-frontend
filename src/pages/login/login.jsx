import React, { useState,useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import LeftImage from '../../assets/6269576.png';
import { useSearchParams } from 'react-router-dom';

export default function Login() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const [loginEmail, setLoginEmail] = useState('');
  const [loginEmailError, setLoginEmailError] = useState('');
  const [password, setPassword] = useState('');

  // New state for signup/otp flow
  const [mode, setMode] = useState('login'); // 'login' | 'signup' | 'otp' | 'done'
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('info'); // 'info' | 'error' | 'success'

  // new state + refs for 6-box OTP input
  const [otpDigits, setOtpDigits] = useState(Array(6).fill(''));
  const inputsRef = React.useRef([]);

  const BASE_URL = import.meta.env.VITE_API_URL;

  useEffect(() => {
  const emailParam = searchParams.get("email");
  const action = searchParams.get("action");
  if (emailParam && action === "register") {
    setEmail(emailParam);
    setMode("otp");
    sendOtpSSO(emailParam);
  }
    searchParams.delete("action");
    searchParams.delete("email");
    setSearchParams(searchParams, { replace: true });
  }, [searchParams]);

  const validateEmail = (value) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  };

  const sendOtpSSO = async (ssoemail) => {
  try {
    const response = await fetch(`${BASE_URL}/otp/send-otp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: ssoemail }),
    });

    // try to parse body for detailed error info
    const body = await response.json().catch(() => ({}));

    if (!response.ok) {
      setMessage(body.detail || body.error || body.message || "Failed to send OTP");
      setMessageType("error");
      return;
    }

    setMessage(`OTP sent to ${ssoemail}`);
    setMessageType("success");
    setMode("otp");
    setOtpDigits(Array(6).fill(''));
    setTimeout(() => inputsRef.current[0]?.focus(), 50);

  } catch (err) {
    console.error(err);
    setMessage("Something went wrong. Please try again.");
    setMessageType("error");
  }
};

const sendOtp = async (e) => {

  e.preventDefault();

  if (!email || !validateEmail(email)) {
    setMessage("Please enter a valid email.");
    setMessageType("error");
    return;
  }
setMode("otp");
  try {
    const response = await fetch(`${BASE_URL}/otp/send-otp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });

    // try to parse body for detailed error info
    const body = await response.json().catch(() => ({}));

    if (!response.ok) {
      setMessage(body.detail || body.error || body.message || "Failed to send OTP");
      setMessageType("error");
      return;
    }

    setMessage(`OTP sent to ${email}`);
    setMessageType("success");
    setOtpDigits(Array(6).fill(''));
    setTimeout(() => inputsRef.current[0]?.focus(), 50);

  } catch (err) {
    console.error(err);
    setMessage("Something went wrong. Please try again.");
    setMessageType("error");
  }
};

const verifyOtp = async (e) => {
  e.preventDefault();

  const entered = otpDigits.join('');
  if (entered.length < 6) {
    setMessage("Please enter the 6-digit OTP.");
    setMessageType("error");
    return;
  }

  try {
    const res = await fetch(`${BASE_URL}/otp/verify-otp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, otp: entered }),
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      setMessage(errorData.detail || "OTP verification failed");
      setMessageType("error");
      // clear inputs on failure
      setOtpDigits(Array(6).fill(''));
      setTimeout(() => inputsRef.current[0]?.focus(), 50);
      return;
    }

    const data = await res.json().catch(() => ({}));
    setMessage(data.message || "OTP verified successfully!");
    setMessageType("success");

    // clear otp inputs after successful verification
    setOtpDigits(Array(6).fill(''));
    // remove focus from inputs
    inputsRef.current.forEach((inp) => inp && inp.blur());

    // navigate to account setup page
    // adjust path if your route is different
    navigate('/account-setup', { replace: true });

  } catch (err) {
    console.error("Error verifying OTP:", err);
    setMessage("Something went wrong. Please try again.");
    setMessageType("error");
    // clear inputs on error
    setOtpDigits(Array(6).fill(''));
    setTimeout(() => inputsRef.current[0]?.focus(), 50);
  }
};

  const handleOtpChange = (index, value) => {
    const digit = value.replace(/\D/g, '').slice(0, 1);
    const next = [...otpDigits];
    next[index] = digit;
    setOtpDigits(next);
    if (digit && index < 5) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (e, index) => {
    if (e.key === 'Backspace') {
      if (otpDigits[index]) {
        // clear current
        const next = [...otpDigits];
        next[index] = '';
        setOtpDigits(next);
      } else if (index > 0) {
        inputsRef.current[index - 1]?.focus();
        const next = [...otpDigits];
        next[index - 1] = '';
        setOtpDigits(next);
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      inputsRef.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < 5) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handleOtpPaste = (e) => {
    e.preventDefault();
    const paste = (e.clipboardData || window.clipboardData).getData('text');
    const digits = paste.replace(/\D/g, '').slice(0, 6).split('');
    if (digits.length === 0) return;
    const next = [...otpDigits];
    for (let i = 0; i < 6; i++) {
      next[i] = digits[i] ?? '';
    }
    setOtpDigits(next);
    // focus the first empty box or last box if all filled
    const firstEmpty = next.findIndex(d => !d);
    const focusIndex = firstEmpty === -1 ? 5 : firstEmpty;
    inputsRef.current[focusIndex]?.focus();
  };

  const handleGoogleLogin = () => {
    window.location.href = `${BASE_URL}/google_auth/login/google`;
  };

  return (
    <div className="min-h-screen bg-neutral-900 flex">
      {/* Left side - Fitness Tracker */}
      <div className="flex-[1.6] flex items-center justify-center p-6">
        <img
          src={LeftImage}
          alt="Fitness"
          className="w-full max-w-[900px] h-auto max-h-[92vh] object-contain"
        />
      </div>

      {/* Right side - Login / Signup Form */}
      <div className="flex-[0.6] flex items-center justify-center p-6 pr-12">
        <div className="w-full max-w-sm mx-auto">
          {mode === 'login' && (
            <>
              <h1 className="text-white text-3xl font-semibold mb-8 tracking-wide text-center">
                Welcome to Flow!
              </h1>

              <div className="space-y-6">
                <div>
                  <input
                    type="email"
                    placeholder="Email"
                    value={loginEmail}
                    onChange={(e) => {
                      setLoginEmail(e.target.value);
                      if (loginEmailError) setLoginEmailError('');
                    }}
                    onBlur={(e) => {
                      if (e.target.value && !validateEmail(e.target.value)) {
                        setLoginEmailError('Please enter a valid email address.');
                      } else {
                        setLoginEmailError('');
                      }
                    }}
                    className={`w-full px-4 py-3 bg-neutral-700 rounded-full text-white placeholder-gray-400 focus:outline-none focus:bg-neutral-600 transition-colors ${loginEmailError ? 'ring-2 ring-red-500' : ''}`}
                  />
                  {loginEmailError && <div className="text-sm text-red-400 mt-2 px-3">{loginEmailError}</div>}
                </div>

                <div>
                  <input
                    type="password"
                    placeholder="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-4 py-3 bg-neutral-700 rounded-full text-white placeholder-gray-400 focus:outline-none focus:bg-neutral-600 transition-colors"
                  />
                  <div className="text-right mt-2 mr-5">
                    <a
                      href="#"
                      className="text-purple-400 hover:text-purple-300 text-xs transition-colors"
                    >
                      forgot password?
                    </a>
                  </div>
                </div>

                <button className="w-full py-3 mt-3 bg-purple-600 hover:bg-purple-700 text-white font-medium rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-opacity-50">
                  Login
                </button>

                <div className="flex items-center my-8">
                  <div className="flex-1 border-t border-gray-600"></div>
                  <span className="px-4 text-gray-400 text-sm">OR</span>
                  <div className="flex-1 border-t border-gray-600"></div>
                </div>

                <div className="flex space-x-4 mb-6">
                  <button className="flex-1 py-3 bg-white hover:bg-neutral-700 text-gray-800 font-medium rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-gray-300 focus:ring-opacity-50 flex items-center justify-center space-x-2"
                  onClick={handleGoogleLogin}
                  >
                    <svg className="w-5 h-5" viewBox="0 0 24 24">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                    </svg>
                    <span>Google</span>
                  </button>

                  <button className="flex-1 py-3 bg-black hover:bg-neutral-700 text-white font-medium rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-opacity-50 flex items-center justify-center space-x-2">
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/>
                    </svg>
                    <span>Apple</span>
                  </button>
                </div>

                <div className="text-center text-gray-400">
                  Don't have an account?{' '}
                  <a
                    href="#"
                    onClick={(e) => { e.preventDefault(); setMode('signup'); setMessage(''); }}
                    className="text-purple-400 hover:text-purple-300 transition-colors font-medium"
                  >
                    Sign up
                  </a>
                </div>
              </div>
            </>
          )}

          {mode === 'signup' && (
            <>
              <h1 className="text-gray-200 text-xl font-medium mb-6 tracking-wide text-center">
                Enter a valid email
              </h1>
 
              <form onSubmit={sendOtp} className="space-y-4">
                <div>
                  <input
                    type="email"
                    placeholder="Email address"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-4 py-3 bg-neutral-700 rounded-full text-white placeholder-gray-400 focus:outline-none focus:bg-neutral-600 transition-colors"
                  />
                </div>

                <div className="flex items-center justify-between">
                  <button
                    type="submit"
                    className="py-3 px-6 bg-purple-600 hover:bg-purple-700 text-white font-medium rounded-full transition-colors focus:outline-none"
                  >
                    Send OTP
                  </button>
                  <button
                    type="button"
                    onClick={() => { setMode('login'); setMessage(''); }}
                    className="py-3 px-4 bg-red-600 hover:bg-red-700 text-white font-medium rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-opacity-50"
                  >
                    Cancel
                  </button>
                </div>

                {message && (
                  <div className={`text-sm text-center ${messageType === 'error' ? 'text-red-400' : messageType === 'success' ? 'text-green-400' : 'text-gray-300'}`}>
                    {message === 'OTP sent to' ? (
                      <>OTP sent to <span className="text-white font-semibold ml-1">{email}</span></>
                    ) : (
                      message
                    )}
                  </div>
                )}
              </form>
            </>
          )}

          {mode === 'otp' && (
            <>
              <h1 className="text-gray-100 text-2xl font-semibold mb-6 tracking-wide text-center">
                Enter OTP
              </h1>
 
              <form onSubmit={verifyOtp} className="space-y-4">
                {/* wrap inputs + buttons in a shrink-to-fit column so buttons sit exactly inside input edges */}
                <div className="flex flex-col items-center gap-4 w-fit mx-auto">
                  <div className="flex justify-center gap-3">
                    {otpDigits.map((digit, idx) => (
                      <input
                        key={idx}
                        ref={el => inputsRef.current[idx] = el}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        value={digit}
                        onChange={(e) => handleOtpChange(idx, e.target.value)}
                        onKeyDown={(e) => handleOtpKeyDown(e, idx)}
                        onPaste={handleOtpPaste}
                        className="w-12 h-12 text-center text-lg bg-neutral-700 rounded-md text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
                      />
                    ))}
                  </div>

                  <div className="flex justify-between w-full">
                    <button
                      type="submit"
                      className="py-3 px-6 bg-purple-600 hover:bg-purple-700 text-white font-medium rounded-full transition-colors focus:outline-none"
                    >
                      Verify
                    </button>
                    <button
                      type="button"
                      onClick={() => { setMode('signup'); setMessage(''); }}
                      className="py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-full transition-colors flex items-center justify-center space-x-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50"
                    >
                      <svg className="w-4 h-4 -ml-1" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                        <path fillRule="evenodd" d="M9.707 14.707a1 1 0 01-1.414 0L4.586 11l3.707-3.707a1 1 0 011.414 1.414L7.414 11l2.293 2.293a1 1 0 010 1.414z" clipRule="evenodd" />
                        <path fillRule="evenodd" d="M14 11a1 1 0 01-1 1H6a1 1 0 110-2h7a1 1 0 011 1z" clipRule="evenodd" />
                      </svg>
                      <span>Back</span>
                    </button>
                  </div>
                </div>

                {message && (
                  <div className={`text-sm text-center ${messageType === 'error' ? 'text-red-400' : messageType === 'success' ? 'text-green-400' : 'text-gray-300'}`}>
                    {message === 'OTP sent to' ? (
                      <>OTP sent to <span className="text-white font-semibold ml-1">{email}</span></>
                    ) : (
                      message
                    )}
                  </div>
                )}
              </form>
            </>
          )}

          {mode === 'done' && (
            <div className="text-center">
              <h2 className="text-white text-xl font-medium mb-4">All set!</h2>
              <p className="text-gray-300 mb-6">{message}</p>
              <button
                onClick={() => { setMode('login'); setEmail(''); setMessage(''); }}
                className="py-3 px-6 bg-purple-600 hover:bg-purple-700 text-white font-medium rounded-full transition-colors focus:outline-none"
              >
                Go to Login
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}