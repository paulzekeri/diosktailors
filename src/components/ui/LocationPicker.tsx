import { AppText } from '@/components/ui/AppText';
import { TextField } from '@/components/ui/TextField';
import { SUPPORTED_COUNTRIES, statesForCountry } from '@/lib/locations';
import { colors, fontFamily, layout, radius, spacing } from '@/theme';

type Props = {
  country: string;
  state: string;
  town: string;
  onChangeCountry: (country: string) => void;
  onChangeState: (state: string) => void;
  onChangeTown: (town: string) => void;
  countryError?: string;
  stateError?: string;
  townError?: string;
  compact?: boolean;
};

export function LocationPicker({
  country,
  state,
  town,
  onChangeCountry,
  onChangeState,
  onChangeTown,
  countryError,
  stateError,
  townError,
  compact = false,
}: Props) {
  const states = statesForCountry(country);

  const selectStyle = (hasError?: boolean) => ({
    width: '100%',
    minHeight: layout.inputHeight,
    borderRadius: radius.sm,
    border: `1px solid ${hasError ? colors.danger : colors.borderStrong}`,
    backgroundColor: colors.surfaceWell,
    color: colors.ink,
    fontFamily: fontFamily.regular,
    fontSize: 15,
    paddingLeft: spacing.md,
    paddingRight: spacing.md,
    outline: 'none',
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: compact ? spacing.sm : spacing.md }}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: spacing.md,
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs + 2 }}>
          <AppText variant="label" color={colors.inkMuted}>
            Country
          </AppText>
          <select
            aria-label="Country"
            value={country}
            onChange={(e) => {
              const nextCountry = e.target.value;
              onChangeCountry(nextCountry);
              const nextStates = statesForCountry(nextCountry);
              if (nextStates.length > 0 && !nextStates.includes(state)) {
                onChangeState(nextStates[0] === 'Lagos' ? 'Lagos' : '');
              }
            }}
            style={selectStyle(Boolean(countryError))}
          >
            {SUPPORTED_COUNTRIES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          {countryError ? (
            <AppText variant="caption" color={colors.danger}>
              {countryError}
            </AppText>
          ) : null}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs + 2 }}>
          <AppText variant="label" color={colors.inkMuted}>
            {country === 'Ghana' ? 'Region' : 'State / Region'}
          </AppText>
          {states.length > 0 ? (
            <select
              aria-label={country === 'Ghana' ? 'Region' : 'State'}
              value={state}
              onChange={(e) => onChangeState(e.target.value)}
              style={selectStyle(Boolean(stateError))}
            >
              <option value="">Select {country === 'Ghana' ? 'region' : 'state'}...</option>
              {states.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          ) : (
            <input
              type="text"
              aria-label="State or region"
              value={state}
              onChange={(e) => onChangeState(e.target.value)}
              placeholder="Enter state or region"
              style={selectStyle(Boolean(stateError))}
            />
          )}
          {stateError ? (
            <AppText variant="caption" color={colors.danger}>
              {stateError}
            </AppText>
          ) : null}
        </div>
      </div>

      <TextField
        label="Town / City"
        value={town}
        onChangeText={onChangeTown}
        placeholder={country === 'Ghana' ? 'e.g. Accra, Kumasi, Takoradi' : 'e.g. Lekki, Surulere, Ikeja'}
        error={townError}
      />
    </div>
  );
}
