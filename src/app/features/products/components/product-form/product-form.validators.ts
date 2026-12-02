import { AbstractControl, AsyncValidatorFn, ValidationErrors, ValidatorFn } from '@angular/forms';
import { Observable, catchError, map, of } from 'rxjs';

function parseIsoDateLocal(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
}

export function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addOneYearIso(releaseIso: string): string {
  const base = parseIsoDateLocal(releaseIso);
  if (!base) return '';

  const targetYear = base.getFullYear() + 1;
  const month = base.getMonth();
  const day = base.getDate();

  // Ajusta 29 de febrero a 28 de febrero si el año destino no es bisiesto
  const candidate = new Date(targetYear, month, day);
  if (candidate.getMonth() !== month) {
    candidate.setFullYear(targetYear, month + 1, 0);
  }

  const y = candidate.getFullYear();
  const m = String(candidate.getMonth() + 1).padStart(2, '0');
  const d = String(candidate.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function minTodayDateValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value = String(control.value ?? '').trim();
    if (!value) return null;

    const selected = parseIsoDateLocal(value);
    const today = parseIsoDateLocal(todayIsoDate());
    if (!selected || !today) return { invalidDate: true };

    return selected.getTime() < today.getTime() ? { minToday: true } : null;
  };
}

export function exactOneYearAfterValidator(releaseFieldName = 'date_release'): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const revisionValue = String(control.value ?? '').trim();
    if (!revisionValue) return null;

    const parent = control.parent;
    const releaseValue = String(parent?.get(releaseFieldName)?.value ?? '').trim();
    if (!releaseValue) return null;

    const expectedRevision = addOneYearIso(releaseValue);
    if (!expectedRevision) return null;

    return revisionValue !== expectedRevision ? { exactOneYear: { expected: expectedRevision } } : null;
  };
}

export function uniqueProductIdValidator(
  checkExists: (id: string) => Observable<boolean>,
  currentId?: string,
): AsyncValidatorFn {
  return (control: AbstractControl): Observable<ValidationErrors | null> => {
    const value = String(control.value ?? '').trim();
    if (!value || (currentId && value === currentId)) {
      return of(null);
    }

    return checkExists(value).pipe(
      map((exists) => (exists ? { idExists: true } : null)),
      catchError(() => of({ idCheckError: true })),
    );
  };
}