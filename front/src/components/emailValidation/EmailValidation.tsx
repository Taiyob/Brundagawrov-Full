/* eslint-disable @typescript-eslint/no-explicit-any */
import { useSearchParams, useNavigate } from "react-router-dom";
import { useState } from "react";
import { useVerifyEmailMutation } from "../../redux/api/auth/authAPi";

const EmailValidation = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [verifyEmail] = useVerifyEmailMutation();

  const [status, setStatus] = useState<
    "idle" | "verifying" | "success" | "error"
  >("idle");
  const [message, setMessage] = useState("");

  const id = searchParams.get("id");
  const token = searchParams.get("token");

  const handleVerify = async () => {
    if (!id || !token) {
      setStatus("error");
      setMessage("Invalid verification link.");
      return;
    }

    setStatus("verifying");

    try {
      const res = await verifyEmail({ id, token }).unwrap();
      setStatus("success");
      setMessage(res.message || "Email verified successfully!");
    } catch (err: any) {
      setStatus("error");
      setMessage(err.data?.message || "Failed to verify email.");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="bg-white shadow-md rounded-lg p-8 max-w-md w-full text-center">
        <h2 className="text-2xl font-semibold mb-4">Email Verification</h2>

        {status === "idle" && (
          <>
            <p className="text-gray-600 mb-6">
              Click the button below to verify your email address.
            </p>
            <button
              onClick={handleVerify}
              className="w-full cursor-pointer bg-primary text-white py-2 px-4 rounded-md hover:bg-primary/90 transition-all"
            >
              Verify Email
            </button>
          </>
        )}

        {status === "verifying" && (
          <p className="text-blue-500 font-medium">Verifying...</p>
        )}

        {(status === "success" || status === "error") && (
          <>
            <p
              className={`mb-4 font-medium ${
                status === "success" ? "text-green-600" : "text-red-600"
              }`}
            >
              {message}
            </p>
            {status === "success" && (
              <button
                onClick={() => navigate("/")}
                className="w-full cursor-pointer bg-primary text-white py-2 px-4 rounded-md hover:bg-primary/90 transition-all"
              >
                Go to Login
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default EmailValidation;
