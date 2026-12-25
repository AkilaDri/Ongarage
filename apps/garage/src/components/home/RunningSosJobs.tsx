import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { breakdownInfo, Colors, FONTS, navy, softCard, themedStyles } from '@ongarage/shared';
import { useGarage } from '../../context/GarageContext';
import { sosSteps, sosStepIndex, sosStepLabel } from '../../screens/SOSDispatchScreen';
import { callCustomer } from '../../utils/contact';

/**
 * SOS jobs the garage has accepted and not finished, pinned at the top of Home in every layout: where the job is, who went, and one tap
 * back into it. Without it a job left on screen could only be found again through the SOS page.
 */
export const RunningSosJobs: React.FC = () => {
  const { activeJobs, team, hasTeam, resumeDispatch } = useGarage();
  if (!activeJobs.length) return null;
  return (
    <View style={styles.zone}>
      <Text style={styles.head} accessibilityRole="header">
        දැනට යන SOS රැකියාව
      </Text>
      {activeJobs.map((job) => {
        const { customer, breakdownId, distanceKm } = job.request;
        const label = breakdownInfo(breakdownId).label;
        const who = job.mechanicId === 'owner' ? 'ඔබ' : team.find((m) => m.id === job.mechanicId)?.name;
        const step = sosStepIndex(job.stage, !hasTeam);
        const steps = sosSteps(!hasTeam);
        const approval = job.priceApproval?.status === 'pending';
        return (
          <View key={job.id} style={[styles.card, { borderColor: navy() }]}>
            <Text style={styles.title} numberOfLines={2}>
              {label} · {customer.name}
            </Text>
            <Text style={styles.sub} numberOfLines={1}>
              {who ? `${who} · ` : ''}
              {distanceKm.toFixed(1)} km
            </Text>
            <View style={styles.steps}>
              {steps.map((s, i) => (
                <View key={s} style={[styles.step, i <= step && { backgroundColor: navy() }]} />
              ))}
            </View>
            <Text style={[styles.sub, approval && styles.urgent]} numberOfLines={2}>
              {approval ? 'මිල අනුමැතිය ඔබෙන් බලාපොරොත්තුවෙන්' : `පියවර ${step + 1} / ${steps.length} · ${sosStepLabel(job.stage)}`}
            </Text>
            <View style={styles.buttons}>
              <Pressable style={styles.call} onPress={() => callCustomer(customer.phone)} accessibilityRole="button" accessibilityLabel={`Call ${customer.name}`}>
                <Text style={styles.callText}>අමතන්න</Text>
              </Pressable>
              <Pressable style={[styles.open, { backgroundColor: navy() }]} onPress={() => resumeDispatch(job.id)} accessibilityRole="button" accessibilityLabel={`Open running SOS job: ${customer.name}`}>
                <Text style={styles.openText}>රැකියාව බලන්න</Text>
              </Pressable>
            </View>
          </View>
        );
      })}
    </View>
  );
};

const styles = themedStyles(
  () =>
    StyleSheet.create({
      zone: { marginBottom: 8 },
      head: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted, paddingHorizontal: 4, marginBottom: 8 },
      card: { ...softCard(), borderRadius: 22, borderWidth: 2, padding: 16, marginBottom: 8 },
      title: { fontSize: 17, lineHeight: 24, fontFamily: FONTS.bodyBold, color: Colors.textMain },
      sub: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
      urgent: { color: '#d92d20', fontFamily: FONTS.bodyBold },
      steps: { flexDirection: 'row', gap: 4, marginTop: 12, marginBottom: 4 },
      step: { flex: 1, height: 8, borderRadius: 4, backgroundColor: Colors.borderColor },
      buttons: { flexDirection: 'row', gap: 8, marginTop: 8 },
      call: { minHeight: 44, minWidth: 88, paddingHorizontal: 16, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: '#e8f0fc' },
      callText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyBold, color: '#1c69d4' },
      open: { flex: 1, minHeight: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
      openText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyBold, color: '#ffffff' },
    }),
  { exactType: true },
);
