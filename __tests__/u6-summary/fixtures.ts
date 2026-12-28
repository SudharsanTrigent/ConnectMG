/**
 * Invented answers for the Summary tests (U6). Every name starts with TEST and
 * nothing is copied from a real server. Release-path tests pass the build kind
 * as an input and never reach a network.
 */
import type { TransportResponse } from '../../src/data/transport';
import type { AgentRecord } from '../../src/domain/agents';

/** The invented test account username and a normal rep. */
export const TEST_ACCOUNT = 'test.rep';
export const NORMAL_REP = 'Real.Rep';

/** The agent record answer (R7) with 5 contact slots, the fourth one empty. */
export const R7_FULL: Record<string, unknown> = {
  AGENT_NUMBER: '900101',
  AGENT_NAME1: 'TEST Summary Agency',
  agent_current_status: 'A',
  AGENT_STATUS: 'A',
  AGENT_SUSP_CODE: '',
  AGENT_AGENCY_CODE: 'TESTGRP',
  AGENT_EMAIL_ADDR: 'owner@test.invalid',
  AGENT_PH_AREA: '555',
  AGENT_PH_NBR1: '010',
  AGENT_PH_NBR2: '0101',
  AGENT_PHY_ADDR1: '1 Test Street',
  AGENT_PHY_CITY: 'Testville',
  AGENT_PHY_ST: 'TX',
  AGENT_PHY_ZIP1: '00001',
  AGENT_PHY_LATITUDE: '10.5',
  AGENT_PHY_LONGITUDE: '20.5',
  marketing_rep: 'test.rep.two',
  AGENT_UW_GRADE: '001',
  AGENT_PREM_VOLUME: '000000250000',
  AGENT_COMPARATIVE_RATER: 'ITC',
  AGENT_E_AND_O: '20271231',
  AGENT_E_AND_O_LIM: '1000000',
  AGENT_MON_OPEN_TIME: '09300000',
  AGENT_MON_CLOSE_TIME: '17000000',
  AGENT_TUES_OPEN_TIME: '09300000',
  AGENT_TUES_CLOSE_TIME: '17000000',
  AGENT_WED_OPEN_TIME: '09300000',
  AGENT_WED_CLOSE_TIME: '17000000',
  AGENT_THUR_OPEN_TIME: '09300000',
  AGENT_THUR_CLOSE_TIME: '17000000',
  AGENT_FRI_OPEN_TIME: '09300000',
  AGENT_FRI_CLOSE_TIME: '17000000',
  AGENT_SAT_OPEN_TIME: '99999999',
  AGENT_SAT_CLOSE_TIME: '99999999',
  AGENT_SUN_OPEN_TIME: '00000000',
  AGENT_SUN_CLOSE_TIME: '00000000',
  callplan_total_checkins: '3',
  callplan_last_visit_date: '20261201',
  Contacts: [
    {
      AGENT_CONTACT_NAME: 'TEST Anna',
      AGENT_CONTACT_TITLE: 'Owner',
      AGENT_CONTACT_EMAIL: 'anna@test.invalid',
    },
    {
      AGENT_CONTACT_NAME: 'TEST Ben',
      AGENT_CONTACT_TITLE: 'CSR',
      AGENT_CONTACT_EMAIL: 'ben@test.invalid',
    },
    {
      AGENT_CONTACT_NAME: 'TEST Cy',
      AGENT_CONTACT_TITLE: 'Clerk',
      AGENT_CONTACT_EMAIL: 'cy@test.invalid',
    },
    {
      AGENT_CONTACT_NAME: '',
      AGENT_CONTACT_TITLE: '',
      AGENT_CONTACT_EMAIL: '',
    },
    {
      AGENT_CONTACT_NAME: 'TEST Eve',
      AGENT_CONTACT_TITLE: 'Broker',
      AGENT_CONTACT_EMAIL: 'eve@test.invalid',
    },
  ],
  AGENT_COMPETITORS: [
    {
      COMPETITOR_COMPANY_NAME: 'TEST Rival One',
      COMPETITOR_STATE: 'TX',
      COMPETITOR_ID: '11',
      IS_AGENT_ASSIGNED: 'YES',
    },
    {
      COMPETITOR_COMPANY_NAME: 'TEST Rival Two',
      COMPETITOR_STATE: 'TX',
      COMPETITOR_ID: '12',
      IS_AGENT_ASSIGNED: 'NO',
    },
    {
      COMPETITOR_COMPANY_NAME: 'TEST Rival Three',
      COMPETITOR_STATE: 'FL',
      COMPETITOR_ID: '13',
      IS_AGENT_ASSIGNED: 'YES',
    },
  ],
  AGENT_NOTES: [
    {
      NOTES_SUBJECT: 'TELEPHONE CONTACT - I',
      NOTES_LINES: 'TEST first call',
      NOTES_DATE: '202612011530',
      NOTES_CREATE_USER: 'TEST.REP',
    },
    {
      NOTES_SUBJECT: 'EMAIL CONTACT - A',
      NOTES_LINES: 'TEST second note',
      NOTES_CREATE_DATE: '20261202',
      NOTES_CREATE_TIME: '093000',
      NOTES_CREATE_USER: 'TEST.REP',
    },
  ],
};

/** An agent with 344 notes, oldest first, numbered in the text. */
export function r7WithNotes(count: number): Record<string, unknown> {
  const notes = Array.from({ length: count }, (_, index) => {
    const day = String((index % 27) + 1).padStart(2, '0');
    return {
      NOTES_SUBJECT: 'TELEPHONE CONTACT - I',
      NOTES_LINES: `TEST note ${index + 1}`,
      NOTES_CREATE_DATE: `202610${day}`,
      NOTES_CREATE_TIME: '101500',
      NOTES_CREATE_USER: 'TEST.REP',
    };
  });
  return { ...R7_FULL, AGENT_NOTES: notes };
}

/** A production answer (R8 `mobile_mktg_store`). */
export const R8_PRODUCTION: Record<string, unknown> = {
  success: [
    {
      NBC_MTD: 4,
      NBC_MTD_DELTA_D: 1,
      NBC_YTD: 40,
      NBC_YTD_DELTA_D: 5,
      NBC_ITD: 400,
      NBC_ITD_DELTA_D: 20,
      IL_MTD: 10,
      EP_MTD: 100,
      IL_YTD: 200,
      EP_YTD: 1000,
      IL_ITD: 3000,
      EP_ITD: 10000,
      WP_MTD: 25000,
      WP_MTD_DELTA_D: 1000,
      WP_YTD: 250000,
      WP_YTD_DELTA_D: 10000,
      WP_ITD: 2500000,
      WP_ITD_DELTA_D: 50000,
      PIF_MTD: 120,
      PIF_MTD_DELTA_D: 3,
      RQC_MTD: 2,
      RQC_MTD_DELTA_D: 1,
      RQC_YTD: 20,
      RQC_YTD_DELTA_D: 2,
      RQC_ITD: 200,
      RQC_ITD_DELTA_D: 10,
    },
  ],
};

export const R8_PRODUCTION_EMPTY: Record<string, unknown> = { success: [] };

/** The success answer of an edit call. */
export const EDIT_SUCCESS: Record<string, unknown> = { success: 'TEST saved' };

/** A body no parser can read. */
export const MALFORMED_BODY: unknown = 'not an object';

export const FAILING_ANSWER: TransportResponse = {
  status: 500,
  body: { message: 'TEST service is down' },
};

/** A parsed record for tests that do not go through the parser. */
export function makeRecord(overrides: Partial<AgentRecord> = {}): AgentRecord {
  return {
    agentNumber: '900101',
    name: 'TEST Summary Agency',
    status: 'A',
    statusCode: 'A',
    suspensionCode: '',
    suspensionReason: '',
    suspensionDate: null,
    agentId: '1',
    agencyCode: 'TESTGRP',
    email: 'owner@test.invalid',
    phone: '555-010-0101',
    fax: '',
    address1: '1 Test Street',
    address2: '',
    city: 'Testville',
    state: 'TX',
    zip: '00001',
    county: '',
    latitude: 10.5,
    longitude: 20.5,
    marketingRep: 'test.rep.two',
    marketingRepFullName: '',
    marketingRepEmail: '',
    marketingGrade: '',
    underwritingGrade: '001',
    premiumVolume: '000000250000',
    comparativeRater: 'ITC',
    notifyMethod: '',
    contractDate: null,
    contractVersion: '',
    eAndO: '20271231',
    eAndOLimit: '1000000',
    hours: {
      monOpen: '09300000',
      monClose: '17000000',
      satOpen: '99999999',
      satClose: '99999999',
      sunOpen: '00000000',
      sunClose: '00000000',
    },
    checkInEnabled: true,
    totalCheckIns: '3',
    totalCheckInsByCurrentRep: '1',
    lastVisitDate: '20261201',
    lastVisitByRepDate: null,
    contacts: [
      {
        slot: 1,
        name: 'TEST Anna',
        title: 'Owner',
        email: 'anna@test.invalid',
      },
      { slot: 2, name: 'TEST Ben', title: 'CSR', email: 'ben@test.invalid' },
      { slot: 4, name: '', title: '', email: '' },
    ],
    notes: [],
    marketingAdviceNotes: [],
    competitors: [
      { company: 'TEST Rival One', state: 'TX', id: '11', assigned: true },
      { company: 'TEST Rival Two', state: 'TX', id: '12', assigned: false },
    ],
    officers: [],
    recentPolicies: [],
    ...overrides,
  };
}
