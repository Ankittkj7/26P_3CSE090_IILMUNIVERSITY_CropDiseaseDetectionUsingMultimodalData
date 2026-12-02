import { ChangeEvent, FormEvent, useEffect, useState } from "react";

type PredictionResult = {
  status: string;
  filename?: string;
  crop: string;
  disease: string;
  confidence: number;
  severity: string;
  recommendation: string;
  treatment?: string;
  prevention?: string;
  treatment_hindi?: string;
  prevention_hindi?: string;
  gradcam_url?: string | null;
};

type Environment = {
  temperature: string;
  humidity: string;
  rainfall: string;
  wind_speed: string;
  soil_ph: string;
  soil_moisture: string;
  nitrogen: string;
};

const fields = [
  ["temperature", "Temperature", "°C"],
  ["humidity", "Humidity", "%"],
  ["rainfall", "Rainfall", "mm"],
  ["wind_speed", "Wind Speed", "km/h"],
  ["soil_ph", "Soil pH", "pH"],
  ["soil_moisture", "Soil Moisture", "%"],
  ["nitrogen", "Nitrogen", "ppm"]
] as const;

function Prediction() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string>("");
  const [result, setResult] = useState<PredictionResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [values, setValues] = useState<Environment>({
    temperature: "20",
    humidity: "70",
    rainfall: "100",
    wind_speed: "8",
    soil_ph: "6.2",
    soil_moisture: "65",
    nitrogen: "80"
  });

  useEffect(() => {
    return () => {
      if (preview) {
        URL.revokeObjectURL(preview);
      }
    };
  }, [preview]);

  const handleFile = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0];

    if (!selected) return;

    if (!selected.type.startsWith("image/")) {
      setError("Please select a valid image file.");
      return;
    }

    if (selected.size > 10 * 1024 * 1024) {
      setError("Image size must be less than 10MB.");
      return;
    }

    if (preview) {
      URL.revokeObjectURL(preview);
    }

    setFile(selected);
    setPreview(URL.createObjectURL(selected));
    setResult(null);
    setError("");
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!file) {
      setError("Please upload a crop leaf image first.");
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);

    const formData = new FormData();

    formData.append("file", file);
    formData.append("temperature", values.temperature);
    formData.append("humidity", values.humidity);
    formData.append("rainfall", values.rainfall);
    formData.append("wind_speed", values.wind_speed);
    formData.append("soil_ph", values.soil_ph);
    formData.append("soil_moisture", values.soil_moisture);
    formData.append("nitrogen", values.nitrogen);

    const token = localStorage.getItem("access_token");

    try {
      const response = await fetch("/api/prediction/predict", {
        method: "POST",
        headers: token
          ? {
              Authorization: `Bearer ${token}`
            }
          : undefined,
        body: formData
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof data.detail === "string"
            ? data.detail
            : "Prediction failed."
        );
      }

      setResult(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to connect to prediction service."
      );
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    if (preview) {
      URL.revokeObjectURL(preview);
    }

    setFile(null);
    setPreview("");
    setResult(null);
    setError("");

    setValues({
      temperature: "20",
      humidity: "70",
      rainfall: "100",
      wind_speed: "8",
      soil_ph: "6.2",
      soil_moisture: "65",
      nitrogen: "80"
    });
  };

  const confidence = result
    ? Math.min(100, Math.max(0, result.confidence * 100))
    : 0;

  return (
    <section>
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#66816d]">
        Multimodal Analysis
      </p>

      <h3 className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">
        Analyze Your Crop
      </h3>

      <p className="mt-2 max-w-2xl text-sm leading-6 text-[#718075]">
        Upload a crop leaf image and enter environmental conditions for
        AI-powered disease prediction.
      </p>

      <form onSubmit={handleSubmit}>
        <div className="mt-8 grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
          <div className="rounded-2xl border border-dashed border-[#b8c9b6] bg-white p-6 md:p-10">
            {!preview ? (
              <div className="text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#eaf1e5] text-3xl font-bold text-[#315b3d]">
                  ↑
                </div>

                <h4 className="mt-5 text-xl font-bold">
                  Upload Leaf Image
                </h4>

                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#718075]">
                  Select a clear image of the crop leaf you want to analyze.
                </p>

                <label className="mt-6 inline-flex cursor-pointer rounded-xl bg-[#28543a] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#1d432d]">
                  Choose Image

                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/jpg"
                    onChange={handleFile}
                    className="hidden"
                  />
                </label>

                <p className="mt-4 text-xs text-[#879389]">
                  JPG, JPEG or PNG · Maximum 10MB
                </p>
              </div>
            ) : (
              <div>
                <div className="overflow-hidden rounded-xl bg-[#f1f4ef]">
                  <img
                    src={preview}
                    alt="Selected crop leaf"
                    className="max-h-[420px] w-full object-contain"
                  />
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[#31543d]">
                      {file?.name}
                    </p>

                    <p className="mt-1 text-xs text-[#879389]">
                      {file
                        ? `${(file.size / 1024 / 1024).toFixed(2)} MB`
                        : ""}
                    </p>
                  </div>

                  <label className="cursor-pointer rounded-lg border border-[#cbd8c8] bg-white px-4 py-2 text-xs font-semibold text-[#31543d] transition hover:bg-[#f5f8f3]">
                    Change Image

                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/jpg"
                      onChange={handleFile}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-[#dfe5dc] bg-[#eaf1e5] p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#55725d]">
              AI Model
            </p>

            <h4 className="mt-2 text-xl font-bold">
              Multimodal Diagnosis
            </h4>

            <div className="mt-6 space-y-3">
              <div className="rounded-xl bg-white p-4">
                <p className="text-sm font-semibold">
                  Leaf Image
                </p>

                <p className="mt-1 text-xs text-[#718075]">
                  Visual crop information
                </p>
              </div>

              <div className="rounded-xl bg-white p-4">
                <p className="text-sm font-semibold">
                  Weather Data
                </p>

                <p className="mt-1 text-xs text-[#718075]">
                  Environmental conditions
                </p>
              </div>

              <div className="rounded-xl bg-white p-4">
                <p className="text-sm font-semibold">
                  Soil Data
                </p>

                <p className="mt-1 text-xs text-[#718075]">
                  Field conditions
                </p>
              </div>

              <div className="rounded-xl bg-[#28543a] p-4 text-center text-sm font-semibold text-white">
                AgroFusionAI Model
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 rounded-2xl border border-[#dfe5dc] bg-white p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#77917c]">
            Environmental Conditions
          </p>

          <h4 className="mt-2 text-xl font-bold">
            Field Information
          </h4>

          <p className="mt-1 text-sm text-[#718075]">
            Enter the current environmental and soil values.
          </p>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {fields.map(([key, label, unit]) => (
              <div key={key}>
                <label
                  htmlFor={key}
                  className="text-xs font-medium text-[#718075]"
                >
                  {label}
                </label>

                <div className="mt-2 flex items-center gap-2">
                  <input
                    id={key}
                    type="number"
                    step="any"
                    value={values[key]}
                    onChange={(event) =>
                      setValues({
                        ...values,
                        [key]: event.target.value
                      })
                    }
                    className="w-full rounded-lg border border-[#e0e6dd] bg-[#fafbf8] px-3 py-2 text-sm font-semibold focus:border-[#6f9c68] focus:ring-2 focus:ring-[#dce8d5]"
                  />

                  <span className="text-xs font-medium text-[#819085]">
                    {unit}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {error && (
          <div className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="mt-6 w-full rounded-xl bg-[#28543a] py-4 text-sm font-semibold text-white transition hover:bg-[#1d432d] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? "Analyzing Crop..." : "Analyze Crop"}
        </button>
      </form>

      {loading && (
        <div className="mt-8 rounded-2xl border border-[#dfe5dc] bg-white p-8 text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-[#dce8d5] border-t-[#28543a]" />

          <h4 className="mt-4 text-lg font-bold">
            Analyzing Your Crop
          </h4>

          <p className="mt-2 text-sm text-[#718075]">
            AgroFusionAI is processing the leaf image and environmental data.
          </p>
        </div>
      )}

      {result && !loading && (
        <div className="mt-8 rounded-2xl border border-[#dfe5dc] bg-white p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#77917c]">
                Prediction Result
              </p>

              <h4 className="mt-2 text-2xl font-bold">
                {result.disease}
              </h4>

              {result.crop && (
                <p className="mt-1 text-sm text-[#718075]">
                  Crop:{" "}
                  <span className="font-semibold text-[#425047]">
                    {result.crop}
                  </span>
                </p>
              )}
            </div>

            <span className="rounded-full bg-[#eaf1e5] px-3 py-1.5 text-xs font-semibold text-[#416449]">
              {result.severity}
            </span>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-2">
            <div className="rounded-xl bg-[#eef3eb] p-5">
              <p className="text-xs font-medium text-[#718075]">
                Model Confidence
              </p>

              <p className="mt-2 text-4xl font-bold">
                {confidence.toFixed(2)}%
              </p>

              <div className="mt-4 h-2 overflow-hidden rounded-full bg-white">
                <div
                  className="h-full rounded-full bg-[#3e7650] transition-all duration-700"
                  style={{
                    width: `${confidence}%`
                  }}
                />
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#77917c]">
                Recommendation
              </p>

              <p className="mt-3 text-sm leading-7 text-[#66736a]">
                {result.recommendation}
              </p>
            </div>
          </div>

          {result.treatment && (
            <div className="mt-6 rounded-xl border border-[#dfe5dc] bg-[#f7faf5] p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#55725d]">
                Treatment
              </p>

              <h5 className="mt-2 text-lg font-bold text-[#294c34]">
                Recommended Treatment
              </h5>

              <p className="mt-3 text-sm leading-7 text-[#66736a]">
                {result.treatment}
              </p>

              {result.treatment_hindi && (
                <div className="mt-5 border-t border-[#dfe5dc] pt-5">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#77917c]">
                    उपचार
                  </p>

                  <p className="mt-3 text-sm leading-7 text-[#66736a]">
                    {result.treatment_hindi}
                  </p>
                </div>
              )}
            </div>
          )}

          {result.prevention && (
            <div className="mt-4 rounded-xl border border-[#dfe5dc] bg-[#f7faf5] p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#55725d]">
                Prevention
              </p>

              <h5 className="mt-2 text-lg font-bold text-[#294c34]">
                How to Prevent It
              </h5>

              <p className="mt-3 text-sm leading-7 text-[#66736a]">
                {result.prevention}
              </p>

              {result.prevention_hindi && (
                <div className="mt-5 border-t border-[#dfe5dc] pt-5">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#77917c]">
                    बचाव
                  </p>

                  <p className="mt-3 text-sm leading-7 text-[#66736a]">
                    {result.prevention_hindi}
                  </p>
                </div>
              )}
            </div>
          )}

          <div className="mt-6 rounded-xl bg-[#fafbf8] p-5">
            <p className="text-sm font-bold">
              Analysis Complete
            </p>

            <p className="mt-1 text-xs leading-5 text-[#718075]">
              Result generated by the AgroFusionAI multimodal model using 38
              crop disease classes.
            </p>
          </div>

          <button
            type="button"
            onClick={reset}
            className="mt-6 rounded-xl border border-[#cbd8c8] bg-white px-5 py-3 text-sm font-semibold text-[#31543d] transition hover:bg-[#f5f8f3]"
          >
            Start New Analysis
          </button>
        </div>
      )}
    </section>
  );
}

export default Prediction;