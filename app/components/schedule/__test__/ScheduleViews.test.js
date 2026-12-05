import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import ScheduleTimeline from 'app/components/schedule/ScheduleTimeline';
import PatientAgenda from 'app/components/schedule/PatientAgenda';
import {
  mergeAdjacentActivities,
  timelineRange,
  withDayWindow,
} from 'app/utility/dashboardTimeline';
import { activityCategory } from 'app/utility/activityCategory';

jest.mock('app/components/MedicationModal', () => () => null);

const at = (hhmm) => new Date(`2026-10-19T${hhmm}:00`);
const act = (title, s, e, medications = []) => ({
  activityTitle: title,
  startTime: at(s),
  endTime: at(e),
  medications,
});
const rows = [
  {
    patientID: 1,
    patientName: 'Pat One',
    patientFullName: 'Pat One',
    patientPreferredName: 'P1',
    activities: [act('Walk', '09:00', '09:30'), act('Walk', '09:30', '10:00')],
    date: '2026-10-19',
  },
  {
    patientID: 2,
    patientName: 'Pat Two',
    patientFullName: 'Pat Two',
    patientPreferredName: 'P2',
    activities: [],
    date: '2026-10-19',
  },
];

test('back-to-back blocks of the same activity merge', () => {
  const merged = mergeAdjacentActivities(rows[0].activities);
  expect(merged).toHaveLength(1);
  expect(merged[0].endTime).toEqual(at('10:00'));
  expect(timelineRange(rows)).toEqual([540, 600]);
  // The timeline still shows the whole centre day around those activities.
  expect(withDayWindow(timelineRange(rows))).toEqual([480, 1080]);
  expect(withDayWindow([420, 1200])).toEqual([420, 1200]);
});

test('activity titles map onto legend categories', () => {
  expect(activityCategory('Breathing exercise AM')).toBe('respiratory');
  expect(activityCategory('Vital Check')).toBe('vitals');
  expect(activityCategory('Physio')).toBe('physio');
  expect(activityCategory('Tablet game')).toBe('leisure');
  expect(activityCategory('Free and Easy')).toBe('other');
});

test('timeline renders a row per patient and opens profiles', () => {
  const onPressPatient = jest.fn();
  const { getByTestId, getByText } = render(
    <ScheduleTimeline
      rows={rows}
      onPressPatient={onPressPatient}
      now={at('09:15')}
    />,
  );
  getByTestId('dashboard_timeline_row_1');
  getByText('No activities scheduled');
  fireEvent.press(getByTestId('dashboard_timeline_patient_2'));
  expect(onPressPatient).toHaveBeenCalledWith(2);
});

test('patient view lists patients and toggles favourite', () => {
  const onToggleFavourite = jest.fn();
  const { getByTestId, getByText } = render(
    <PatientAgenda
      rows={rows}
      onToggleFavourite={onToggleFavourite}
      now={at('09:15')}
    />,
  );
  getByText('2 PATIENTS');
  fireEvent.press(getByTestId('dashboard_patient_view_patient_2'));
  fireEvent.press(getByTestId('dashboard_patient_view_favourite'));
  expect(onToggleFavourite).toHaveBeenCalledWith(2);
});
