import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';

import { Button } from '../../../../shared/presentation/components/Button';
import { Chip } from '../../../../shared/presentation/components/Chip';
import { EmptyState } from '../../../../shared/presentation/components/EmptyState';
import { ErrorState } from '../../../../shared/presentation/components/ErrorState';
import { LoadingState } from '../../../../shared/presentation/components/LoadingState';
import { Notice } from '../../../../shared/presentation/components/Notice';
import { colors, spacing } from '../../../../shared/presentation/theme';
import { RECENT_RESERVATIONS_DAYS } from '../../domain/usecases/ListRecentReservationsUseCase';
import { formatDateTime } from '../../../../shared/utils/formatDateTime';
import { reservationSummary } from '../components/reservationLabels';
import { useSession } from '../../../auth/presentation/viewmodels/useSession';
import { ReservationCard } from '../components/ReservationCard';
import type { ReservationsStackParamList } from '../navigation/ReservationsNavigator';
import { useActiveReservations } from '../viewmodels/useActiveReservations';
import { useRecentReservations } from '../viewmodels/useRecentReservations';

type ListView = 'active' | 'recent';

export function ReservationsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<ReservationsStackParamList>>();
  const { params } = useRoute<RouteProp<ReservationsStackParamList, 'ReservationsList'>>();
  const [view, setView] = useState<ListView>('active');
  // Cambiar el estado es solo del administrador (el API lo exige): los demás solo consultan.
  const isAdmin = useSession((state) => state.session?.user.role === 'admin');
  const active = useActiveReservations();
  const recent = useRecentReservations(view === 'recent');
  const vm = view === 'active' ? active : recent;

  const empty =
    view === 'active' ? (
      <EmptyState
        icon="calendar-outline"
        message="No hay reservaciones activas."
        action={{ label: 'Ver las recientes', onPress: () => setView('recent') }}
      />
    ) : (
      <EmptyState
        icon="time-outline"
        message={`No hubo reservaciones en los últimos ${RECENT_RESERVATIONS_DAYS} días.`}
      />
    );

  let content;
  if (vm.isLoading) {
    content = <LoadingState message="Cargando reservaciones…" />;
  } else if (vm.errorMessage && !vm.hasData) {
    content = <ErrorState message={vm.errorMessage} onRetry={vm.refresh} />;
  } else {
    content = (
      <FlatList
        data={vm.reservations}
        keyExtractor={(reservation) => reservation.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <ReservationCard
            reservation={item}
            footer={
              isAdmin && (
                <Button
                  label="Cambiar estado"
                  accessibilityLabel={`Cambiar estado de ${item.customerName}`}
                  variant="outline"
                  onPress={() =>
                    navigation.navigate('ReservationStatus', {
                      id: item.id,
                      customerName: item.customerName,
                      status: item.status,
                      summary: `${formatDateTime(item.dateTime)} · ${reservationSummary(item)}`,
                      when: formatDateTime(item.dateTime),
                      dateTime: item.dateTime,
                      phone: item.customerPhone,
                      email: item.customerEmail,
                    })
                  }
                />
              )
            }
          />
        )}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListHeaderComponent={
          vm.errorMessage ? (
            <Notice message={`No se pudo actualizar: ${vm.errorMessage}`} style={styles.notice} />
          ) : undefined
        }
        ListEmptyComponent={empty}
        refreshControl={
          <RefreshControl
            refreshing={vm.isRefreshing}
            tintColor={colors.brand}
            onRefresh={async () => {
              await vm.refresh();
            }}
          />
        }
      />
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.top}>
        <Button label="Nueva reservación" onPress={() => navigation.navigate('NewReservation')} />
        <View style={styles.views} accessibilityRole="radiogroup">
          <Chip
            variant="tab"
            label="Próximas"
            selected={view === 'active'}
            onPress={() => setView('active')}
          />
          <Chip
            variant="tab"
            label={`Recientes (${RECENT_RESERVATIONS_DAYS} días)`}
            accessibilityLabel="Recientes"
            selected={view === 'recent'}
            onPress={() => setView('recent')}
          />
        </View>
        {params?.notice && <Notice tone="success" message={params.notice} style={styles.notice} />}
      </View>
      {content}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  top: { padding: spacing.lg, paddingBottom: spacing.sm },
  // Barra de pestañas: filete inferior de 1 px; la activa lleva el filete doble ocre.
  views: {
    flexDirection: 'row',
    gap: spacing.lg,
    marginTop: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  notice: { marginTop: spacing.md },
  list: { padding: spacing.lg, paddingTop: spacing.sm, flexGrow: 1 },
  separator: { height: spacing.md },
});
