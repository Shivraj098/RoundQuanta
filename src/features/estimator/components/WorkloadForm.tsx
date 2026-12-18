import { useId, type ChangeEvent, type ReactNode } from 'react';
import type {
  PayloadSizeUnit,
  WorkloadFormErrors,
  WorkloadFormField,
  WorkloadFormValues,
} from '../model/workload-form';

interface WorkloadFormProps {
  readonly values: WorkloadFormValues;
  readonly errors: WorkloadFormErrors;
  readonly onValueChange: (field: WorkloadFormField, value: string) => void;
  readonly onRestoreExample: () => void;
}

interface FieldFrameProps {
  readonly id: string;
  readonly label: string;
  readonly hint: string;
  readonly error?: string | undefined;
  readonly children: ReactNode;
}

interface TextInputFieldProps {
  readonly id: string;
  readonly label: string;
  readonly hint: string;
  readonly value: string;
  readonly error?: string | undefined;
  readonly type?: 'number' | 'text';
  readonly min?: number;
  readonly max?: number;
  readonly step?: number | 'any';
  readonly inputMode?: 'numeric' | 'decimal' | 'text';
  readonly placeholder?: string;
  readonly onChange: (event: ChangeEvent<HTMLInputElement>) => void;
}

const INPUT_CLASS_NAME =
  'min-h-11 w-full rounded-xl border border-white/10 bg-slate-950/80 px-3.5 text-sm text-slate-100 outline-none transition placeholder:text-slate-400 hover:border-white/20 focus:border-cyan-300/60 focus:ring-2 focus:ring-cyan-300/15 aria-[invalid=true]:border-rose-400/60 aria-[invalid=true]:focus:ring-rose-300/10';
const SELECT_CLASS_NAME =
  'min-h-11 w-24 shrink-0 rounded-xl border border-white/10 bg-slate-950/80 px-2.5 text-sm text-slate-200 outline-none transition hover:border-white/20 focus:border-cyan-300/60 focus:ring-2 focus:ring-cyan-300/15';

function FieldFrame({ id, label, hint, error, children }: FieldFrameProps) {
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;

  return (
    <div className="min-w-0">
      <label className="mb-2 block text-sm font-medium text-slate-200" htmlFor={id}>
        {label}
      </label>
      {children}
      <p className="mt-1.5 text-xs leading-5 text-slate-400" id={hintId}>
        {hint}
      </p>
      {error ? (
        <p className="mt-1.5 text-xs leading-5 text-rose-300" id={errorId}>
          {error}
        </p>
      ) : null}
    </div>
  );
}

function TextInputField({
  id,
  label,
  hint,
  value,
  error,
  type = 'number',
  min,
  max,
  step = 'any',
  inputMode = 'decimal',
  placeholder,
  onChange,
}: TextInputFieldProps) {
  const describedBy = error ? `${id}-hint ${id}-error` : `${id}-hint`;

  return (
    <FieldFrame error={error} hint={hint} id={id} label={label}>
      <input
        aria-describedby={describedBy}
        aria-invalid={Boolean(error)}
        className={INPUT_CLASS_NAME}
        id={id}
        inputMode={inputMode}
        max={max}
        min={min}
        onChange={onChange}
        placeholder={placeholder}
        step={step}
        type={type}
        value={value}
      />
    </FieldFrame>
  );
}

function SizeUnitSelect({
  label,
  value,
  onChange,
}: {
  readonly label: string;
  readonly value: PayloadSizeUnit;
  readonly onChange: (event: ChangeEvent<HTMLSelectElement>) => void;
}) {
  return (
    <select
      aria-label={label}
      className={SELECT_CLASS_NAME}
      onChange={onChange}
      value={value}
    >
      <option value="B">Bytes</option>
      <option value="KB">KB</option>
      <option value="MB">MB</option>
    </select>
  );
}

export function WorkloadForm({
  values,
  errors,
  onValueChange,
  onRestoreExample,
}: WorkloadFormProps) {
  const idPrefix = useId();
  const dailyActiveUsersId = `${idPrefix}-daily-active-users`;
  const requestsPerUserId = `${idPrefix}-requests-per-user`;
  const payloadSizeId = `${idPrefix}-payload-size`;
  const readWriteRatioId = `${idPrefix}-read-write-ratio`;
  const peakMultiplierId = `${idPrefix}-peak-multiplier`;
  const cacheHitRateId = `${idPrefix}-cache-hit-rate`;
  const storageOverrideId = `${idPrefix}-storage-override`;
  const storedDataSizeId = `${idPrefix}-stored-data-size`;

  const handlePayloadUnitChange = (event: ChangeEvent<HTMLSelectElement>) => {
    onValueChange('payloadSizeUnit', event.currentTarget.value as PayloadSizeUnit);
  };

  const handleStoredUnitChange = (event: ChangeEvent<HTMLSelectElement>) => {
    onValueChange('storedDataUnit', event.currentTarget.value as PayloadSizeUnit);
  };

  const hasSeparateStoredSize = values.useSeparateStoredSize === 'true';

  return (
    <form
      aria-label="Workload assumptions"
      className="rounded-2xl border border-white/10 bg-slate-900/75 p-5 shadow-2xl shadow-black/10 sm:p-6"
      noValidate
      onSubmit={(event) => event.preventDefault()}
    >
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-cyan-300">
            Inputs
          </p>
          <h2 className="mt-2 text-xl font-semibold tracking-tight text-white">
            Define your workload
          </h2>
          <p className="mt-1.5 max-w-md text-sm leading-6 text-slate-400">
            Start with the assumptions you would establish during a system design
            interview.
          </p>
        </div>
        <span className="shrink-0 rounded-lg border border-white/10 bg-white/[0.035] px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
          Live
        </span>
      </div>

      <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
        <TextInputField
          error={errors.dailyActiveUsers}
          hint="Unique users active during a typical day."
          id={dailyActiveUsersId}
          inputMode="numeric"
          label="Daily active users (DAU)"
          min={0}
          onChange={(event) =>
            onValueChange('dailyActiveUsers', event.currentTarget.value)
          }
          step={1}
          value={values.dailyActiveUsers}
        />

        <TextInputField
          error={errors.requestsPerUserPerDay}
          hint="Average requests generated by one active user in a day."
          id={requestsPerUserId}
          label="Requests per user / day"
          min={0}
          onChange={(event) =>
            onValueChange('requestsPerUserPerDay', event.currentTarget.value)
          }
          value={values.requestsPerUserPerDay}
        />

        <FieldFrame
          error={errors.payloadSize}
          hint="Average application payload transferred for each request."
          id={payloadSizeId}
          label="Average data per request"
        >
          <div className="flex min-w-0 gap-2">
            <input
              aria-describedby={
                errors.payloadSize
                  ? `${payloadSizeId}-hint ${payloadSizeId}-error`
                  : `${payloadSizeId}-hint`
              }
              aria-invalid={Boolean(errors.payloadSize)}
              className={`${INPUT_CLASS_NAME} min-w-0 flex-1`}
              id={payloadSizeId}
              inputMode="decimal"
              min={0}
              onChange={(event) =>
                onValueChange('payloadSize', event.currentTarget.value)
              }
              placeholder="e.g. 1"
              step="any"
              type="number"
              value={values.payloadSize}
            />
            <SizeUnitSelect
              label="Payload size unit"
              onChange={handlePayloadUnitChange}
              value={values.payloadSizeUnit}
            />
          </div>
        </FieldFrame>

        <TextInputField
          error={errors.readWriteRatio}
          hint="Use ratio weights; 9:1 means 90% reads and 10% writes."
          id={readWriteRatioId}
          inputMode="text"
          label="Read-to-write ratio"
          onChange={(event) =>
            onValueChange('readWriteRatio', event.currentTarget.value)
          }
          placeholder="e.g. 9:1"
          type="text"
          value={values.readWriteRatio}
        />

        <div className="sm:col-span-2">
          <TextInputField
            error={errors.peakMultiplier}
            hint="Peak traffic is average RPS multiplied by this factor. It is a workload assumption, not a universal constant."
            id={peakMultiplierId}
            label="Peak-load multiplier"
            min={1}
            onChange={(event) =>
              onValueChange('peakMultiplier', event.currentTarget.value)
            }
            step={0.1}
            value={values.peakMultiplier}
          />
        </div>
      </div>

      <section
        aria-labelledby={`${idPrefix}-advanced-heading`}
        className="mt-7 border-t border-white/10 pt-6"
      >
        <div className="mb-5">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-violet-300">
            Engineering assumptions
          </p>
          <h3
            className="mt-2 text-base font-semibold tracking-tight text-white"
            id={`${idPrefix}-advanced-heading`}
          >
            Explore storage and caching
          </h3>
          <p className="mt-1.5 text-xs leading-5 text-slate-400">
            These optional assumptions help estimate how stored data and a read-through
            cache affect the workload.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <TextInputField
            error={errors.cacheHitRatePercent}
            hint="Share of eligible read requests assumed to be served by the cache. Enter 0–100; this is an assumption, not a measured hit rate."
            id={cacheHitRateId}
            label="Cache hit rate (%)"
            max={100}
            min={0}
            onChange={(event) =>
              onValueChange('cacheHitRatePercent', event.currentTarget.value)
            }
            step={0.1}
            value={values.cacheHitRatePercent}
          />

          <div className="min-w-0 rounded-xl border border-white/8 bg-slate-950/35 p-4 sm:col-span-2">
            <div className="flex items-start gap-3">
              <input
                aria-describedby={`${storageOverrideId}-hint`}
                checked={hasSeparateStoredSize}
                className="mt-1 size-4 shrink-0 accent-cyan-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
                id={storageOverrideId}
                onChange={(event) =>
                  onValueChange(
                    'useSeparateStoredSize',
                    String(event.currentTarget.checked),
                  )
                }
                type="checkbox"
              />
              <div className="min-w-0">
                <label
                  className="cursor-pointer text-sm font-medium text-slate-200"
                  htmlFor={storageOverrideId}
                >
                  Use a separate stored data size per write
                </label>
                <p
                  className="mt-1 text-xs leading-5 text-slate-400"
                  id={`${storageOverrideId}-hint`}
                >
                  Enable this when the amount persisted by a write differs from the
                  average payload transferred over the network. Otherwise, storage
                  inherits the request payload size.
                </p>
              </div>
            </div>

            {hasSeparateStoredSize ? (
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <FieldFrame
                  error={errors.storedDataPerWrite}
                  hint="Average new logical data persisted by one write operation."
                  id={storedDataSizeId}
                  label="Stored data per write"
                >
                  <div className="flex min-w-0 gap-2">
                    <input
                      aria-describedby={
                        errors.storedDataPerWrite
                          ? `${storedDataSizeId}-hint ${storedDataSizeId}-error`
                          : `${storedDataSizeId}-hint`
                      }
                      aria-invalid={Boolean(errors.storedDataPerWrite)}
                      className={`${INPUT_CLASS_NAME} min-w-0 flex-1`}
                      id={storedDataSizeId}
                      inputMode="decimal"
                      min={0}
                      onChange={(event) =>
                        onValueChange('storedDataPerWrite', event.currentTarget.value)
                      }
                      placeholder="e.g. 1"
                      step="any"
                      type="number"
                      value={values.storedDataPerWrite}
                    />
                    <SizeUnitSelect
                      label="Stored data size unit"
                      onChange={handleStoredUnitChange}
                      value={values.storedDataUnit}
                    />
                  </div>
                </FieldFrame>
                <div className="flex items-end">
                  <p className="pb-1 text-xs leading-5 text-slate-400">
                    The annual storage estimate uses this value for every write. It does
                    not include indexes, replication, backups or other infrastructure
                    overhead.
                  </p>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {errors.form ? (
        <p
          className="mt-5 rounded-xl border border-rose-400/20 bg-rose-400/[0.07] px-3.5 py-3 text-sm leading-6 text-rose-200"
          role="alert"
        >
          {errors.form}
        </p>
      ) : null}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">
        <p className="text-xs text-slate-400">
          Estimates update as you edit the assumptions.
        </p>
        <button
          className="inline-flex min-h-10 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] px-3.5 text-xs font-medium text-slate-300 transition hover:border-white/20 hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
          onClick={onRestoreExample}
          type="button"
        >
          Restore example
        </button>
      </div>
    </form>
  );
}
