import React, { useEffect, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { buildEditChange, editValuesOf } from '../../../domain/agentChange';
import type { EditValues } from '../../../domain/agentChange';
import { HOURS_GROUPS } from '../../../domain/agents';
import type { AgentRecord, HoursGroup } from '../../../domain/agents';
import type { ThemeTokens } from '../../../domain/theme';
import type { AgentEdit } from '../../hooks/useAgentEdit';
import { useThemedStyles } from '../../providers/useThemedStyles';
import { CheckRow } from './CheckRow';
import { DialogFrame } from './DialogFrame';
import { TimeField } from './TimeField';

const makeStyles = (t: ThemeTokens) => ({
  label: { fontSize: 14, color: t.textLight, marginTop: 10, marginBottom: 4 },
  input: {
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: t.bgBorderStrong,
    fontSize: 16,
    color: t.textDark,
    backgroundColor: t.bgSurface,
  },
  hours: { marginTop: 14 },
  group: { marginTop: 8 },
  times: { flexDirection: 'row' as const, marginTop: 4 },
  gap: { width: 8 },
});

interface Props {
  record: AgentRecord;
  edit: AgentEdit;
  onClose: () => void;
}

/**
 * Edit agent info and hours (S4): fields start from the held record, Cancel or a
 * tap outside drops them, Update sends only what changed.
 */
export function EditAgentDialog({ record, edit, onClose }: Props) {
  const styles = useThemedStyles(makeStyles);
  const [values, setValues] = useState<EditValues>(() => editValuesOf(record));
  const { clearFailure } = edit;
  useEffect(() => {
    clearFailure();
  }, [clearFailure]);

  const close = () => {
    clearFailure();
    onClose();
  };
  const update = async () => {
    const outcome = await edit.submit(buildEditChange(record, values));
    if (outcome === 'done' || outcome === 'refused') {
      onClose();
    }
  };
  const setHours = (
    group: HoursGroup,
    patch: Partial<EditValues['hours'][HoursGroup]>,
  ) =>
    setValues(held => ({
      ...held,
      hours: { ...held.hours, [group]: { ...held.hours[group], ...patch } },
    }));

  return (
    <DialogFrame
      testID="edit-dialog"
      title="Edit"
      onClose={close}
      failure={edit.failure}
      busy={edit.busy}
      onUpdate={update}
    >
      <Text style={styles.label}>Email</Text>
      <TextInput
        testID="edit-email"
        accessibilityLabel="Email"
        value={values.email}
        onChangeText={email => setValues(held => ({ ...held, email }))}
        autoCapitalize="none"
        keyboardType="email-address"
        style={styles.input}
      />
      <Text style={styles.label}>Phone No</Text>
      <TextInput
        testID="edit-phone"
        accessibilityLabel="Phone No"
        value={values.phone}
        onChangeText={phone => setValues(held => ({ ...held, phone }))}
        keyboardType="phone-pad"
        style={styles.input}
      />
      <Text style={styles.label}>Avg.NB/MO</Text>
      <TextInput
        testID="edit-avg"
        accessibilityLabel="Avg.NB/MO"
        value={values.premiumVolume}
        onChangeText={text =>
          setValues(held => ({
            ...held,
            premiumVolume: text.replace(/\D/g, ''),
          }))
        }
        keyboardType="number-pad"
        style={styles.input}
      />
      <View style={styles.hours}>
        <Text accessibilityRole="header" style={styles.label}>
          Hours
        </Text>
        {HOURS_GROUPS.map(group => {
          const row = values.hours[group];
          const id = group.toLowerCase().replace('-', '');
          return (
            <View key={group} style={styles.group}>
              <CheckRow
                testID={`edit-hours-${id}`}
                label={group}
                kind="box"
                checked={row.enabled}
                onPress={() =>
                  setHours(
                    group,
                    row.enabled
                      ? { enabled: false }
                      : {
                          enabled: true,
                          open: row.open || '9:00 AM',
                          close: row.close || '5:00 PM',
                        },
                  )
                }
              />
              <View style={styles.times}>
                <TimeField
                  testID={`edit-hours-${id}-open`}
                  label="Open"
                  value={row.open}
                  disabled={!row.enabled}
                  onChange={open => setHours(group, { open })}
                />
                <View style={styles.gap} />
                <TimeField
                  testID={`edit-hours-${id}-close`}
                  label="Close"
                  value={row.close}
                  disabled={!row.enabled}
                  onChange={time => setHours(group, { close: time })}
                />
              </View>
            </View>
          );
        })}
      </View>
    </DialogFrame>
  );
}
