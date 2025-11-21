/**
 * DatabaseService - Handles all database operations using SQLite
 */

import {
  enablePromise,
  openDatabase,
  SQLiteDatabase,
} from 'react-native-sqlite-storage';
import {
  TimerEvent,
  EventRecord,
  EventHistoryRecord,
  PluginConfigRecord,
  EventStatus,
} from '@types/index';

// Enable promise API
enablePromise(true);

export class DatabaseService {
  private static instance: DatabaseService;
  private db: SQLiteDatabase | null = null;
  private readonly DB_NAME = 'time_tracker.db';

  private constructor() {}

  public static getInstance(): DatabaseService {
    if (!DatabaseService.instance) {
      DatabaseService.instance = new DatabaseService();
    }
    return DatabaseService.instance;
  }

  /**
   * Initialize database and create tables
   */
  public async initialize(): Promise<void> {
    try {
      this.db = await openDatabase({ name: this.DB_NAME, location: 'default' });
      await this.createTables();
      console.log('Database initialized successfully');
    } catch (error) {
      console.error('Error initializing database:', error);
      throw error;
    }
  }

  /**
   * Create database tables
   */
  private async createTables(): Promise<void> {
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    // Events table
    await this.db.executeSql(`
      CREATE TABLE IF NOT EXISTS events (
        id TEXT PRIMARY KEY,
        plugin_id TEXT NOT NULL,
        name TEXT NOT NULL,
        description TEXT,
        category TEXT NOT NULL,
        status TEXT NOT NULL,
        created_at TEXT NOT NULL,
        scheduled_for TEXT,
        duration INTEGER,
        remaining_time INTEGER,
        started_at TEXT,
        completed_at TEXT,
        recurrence TEXT,
        custom_data TEXT NOT NULL,
        notification_config TEXT NOT NULL
      )
    `);

    // Event history table
    await this.db.executeSql(`
      CREATE TABLE IF NOT EXISTS event_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        event_id TEXT NOT NULL,
        action TEXT NOT NULL,
        timestamp TEXT NOT NULL,
        metadata TEXT,
        FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
      )
    `);

    // Plugin configurations table
    await this.db.executeSql(`
      CREATE TABLE IF NOT EXISTS plugin_configs (
        plugin_id TEXT PRIMARY KEY,
        settings TEXT NOT NULL,
        enabled INTEGER NOT NULL DEFAULT 1,
        installed_at TEXT NOT NULL
      )
    `);

    // Create indexes for better query performance
    await this.db.executeSql(`
      CREATE INDEX IF NOT EXISTS idx_events_status ON events(status)
    `);

    await this.db.executeSql(`
      CREATE INDEX IF NOT EXISTS idx_events_plugin_id ON events(plugin_id)
    `);

    await this.db.executeSql(`
      CREATE INDEX IF NOT EXISTS idx_event_history_event_id ON event_history(event_id)
    `);

    console.log('Database tables created successfully');
  }

  /**
   * Save a new event
   */
  public async saveEvent(event: TimerEvent): Promise<void> {
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    const record: EventRecord = this.eventToRecord(event);

    await this.db.executeSql(
      `INSERT OR REPLACE INTO events (
        id, plugin_id, name, description, category, status, created_at,
        scheduled_for, duration, remaining_time, started_at, completed_at,
        recurrence, custom_data, notification_config
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        record.id,
        record.plugin_id,
        record.name,
        record.description || null,
        record.category,
        record.status,
        record.created_at,
        record.scheduled_for || null,
        record.duration || null,
        record.remaining_time || null,
        record.started_at || null,
        record.completed_at || null,
        record.recurrence || null,
        record.custom_data,
        record.notification_config,
      ],
    );

    // Add to history
    await this.addEventHistory(event.id, 'created');
  }

  /**
   * Get event by ID
   */
  public async getEvent(eventId: string): Promise<TimerEvent | null> {
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    const [result] = await this.db.executeSql('SELECT * FROM events WHERE id = ?', [eventId]);

    if (result.rows.length === 0) {
      return null;
    }

    const record = result.rows.item(0) as EventRecord;
    return this.recordToEvent(record);
  }

  /**
   * Synchronous version of getEvent (for internal use)
   */
  public getEventSync(eventId: string): TimerEvent | null {
    // This is a placeholder - in real implementation, cache events or use async properly
    return null;
  }

  /**
   * Update an event
   */
  public async updateEvent(eventId: string, updates: Partial<TimerEvent>): Promise<void> {
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    const currentEvent = await this.getEvent(eventId);
    if (!currentEvent) {
      throw new Error(`Event not found: ${eventId}`);
    }

    const updatedEvent = { ...currentEvent, ...updates };
    await this.saveEvent(updatedEvent);

    // Add to history
    const action = updates.status
      ? (updates.status as 'created' | 'started' | 'paused' | 'resumed' | 'completed' | 'cancelled' | 'triggered')
      : 'started';
    await this.addEventHistory(eventId, action);
  }

  /**
   * Delete an event
   */
  public async deleteEvent(eventId: string): Promise<void> {
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    await this.db.executeSql('DELETE FROM events WHERE id = ?', [eventId]);
  }

  /**
   * Get events by status
   */
  public async getEventsByStatus(status: EventStatus): Promise<TimerEvent[]> {
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    const [result] = await this.db.executeSql('SELECT * FROM events WHERE status = ?', [status]);

    const events: TimerEvent[] = [];
    for (let i = 0; i < result.rows.length; i++) {
      const record = result.rows.item(i) as EventRecord;
      events.push(this.recordToEvent(record));
    }

    return events;
  }

  /**
   * Get events by plugin
   */
  public async getEventsByPlugin(pluginId: string): Promise<TimerEvent[]> {
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    const [result] = await this.db.executeSql('SELECT * FROM events WHERE plugin_id = ?', [
      pluginId,
    ]);

    const events: TimerEvent[] = [];
    for (let i = 0; i < result.rows.length; i++) {
      const record = result.rows.item(i) as EventRecord;
      events.push(this.recordToEvent(record));
    }

    return events;
  }

  /**
   * Get all events
   */
  public async getAllEvents(): Promise<TimerEvent[]> {
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    const [result] = await this.db.executeSql('SELECT * FROM events ORDER BY created_at DESC');

    const events: TimerEvent[] = [];
    for (let i = 0; i < result.rows.length; i++) {
      const record = result.rows.item(i) as EventRecord;
      events.push(this.recordToEvent(record));
    }

    return events;
  }

  /**
   * Add event history entry
   */
  public async addEventHistory(
    eventId: string,
    action: 'created' | 'started' | 'paused' | 'resumed' | 'completed' | 'cancelled' | 'triggered',
    metadata?: Record<string, any>,
  ): Promise<void> {
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    await this.db.executeSql(
      'INSERT INTO event_history (event_id, action, timestamp, metadata) VALUES (?, ?, ?, ?)',
      [eventId, action, new Date().toISOString(), metadata ? JSON.stringify(metadata) : null],
    );
  }

  /**
   * Get event history
   */
  public async getEventHistory(eventId: string): Promise<EventHistoryRecord[]> {
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    const [result] = await this.db.executeSql(
      'SELECT * FROM event_history WHERE event_id = ? ORDER BY timestamp DESC',
      [eventId],
    );

    const history: EventHistoryRecord[] = [];
    for (let i = 0; i < result.rows.length; i++) {
      history.push(result.rows.item(i) as EventHistoryRecord);
    }

    return history;
  }

  /**
   * Save plugin configuration
   */
  public async savePluginConfig(config: PluginConfigRecord): Promise<void> {
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    await this.db.executeSql(
      'INSERT OR REPLACE INTO plugin_configs (plugin_id, settings, enabled, installed_at) VALUES (?, ?, ?, ?)',
      [config.plugin_id, config.settings, config.enabled ? 1 : 0, config.installed_at],
    );
  }

  /**
   * Update plugin configuration
   */
  public async updatePluginConfig(
    pluginId: string,
    updates: Partial<Omit<PluginConfigRecord, 'plugin_id'>>,
  ): Promise<void> {
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    const setClauses: string[] = [];
    const values: any[] = [];

    if (updates.settings !== undefined) {
      setClauses.push('settings = ?');
      values.push(updates.settings);
    }

    if (updates.enabled !== undefined) {
      setClauses.push('enabled = ?');
      values.push(updates.enabled ? 1 : 0);
    }

    if (setClauses.length === 0) {
      return;
    }

    values.push(pluginId);

    await this.db.executeSql(
      `UPDATE plugin_configs SET ${setClauses.join(', ')} WHERE plugin_id = ?`,
      values,
    );
  }

  /**
   * Get plugin configuration
   */
  public async getPluginConfig(pluginId: string): Promise<PluginConfigRecord | null> {
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    const [result] = await this.db.executeSql(
      'SELECT * FROM plugin_configs WHERE plugin_id = ?',
      [pluginId],
    );

    if (result.rows.length === 0) {
      return null;
    }

    const record = result.rows.item(0);
    return {
      ...record,
      enabled: Boolean(record.enabled),
    };
  }

  /**
   * Get all plugin configurations
   */
  public async getAllPluginConfigs(): Promise<PluginConfigRecord[]> {
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    const [result] = await this.db.executeSql('SELECT * FROM plugin_configs WHERE enabled = 1');

    const configs: PluginConfigRecord[] = [];
    for (let i = 0; i < result.rows.length; i++) {
      const record = result.rows.item(i);
      configs.push({
        ...record,
        enabled: Boolean(record.enabled),
      });
    }

    return configs;
  }

  /**
   * Clear all data (for testing/reset)
   */
  public async clearAllData(): Promise<void> {
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    await this.db.executeSql('DELETE FROM events');
    await this.db.executeSql('DELETE FROM event_history');
    await this.db.executeSql('DELETE FROM plugin_configs');
  }

  /**
   * Close database connection
   */
  public async close(): Promise<void> {
    if (this.db) {
      await this.db.close();
      this.db = null;
    }
  }

  /**
   * Convert TimerEvent to database record
   */
  private eventToRecord(event: TimerEvent): EventRecord {
    return {
      id: event.id,
      plugin_id: event.pluginId,
      name: event.name,
      description: event.description,
      category: event.category,
      status: event.status,
      created_at: event.createdAt.toISOString(),
      scheduled_for: event.scheduledFor?.toISOString(),
      duration: event.duration,
      remaining_time: event.remainingTime,
      started_at: event.startedAt?.toISOString(),
      completed_at: event.completedAt?.toISOString(),
      recurrence: event.recurrence ? JSON.stringify(event.recurrence) : undefined,
      custom_data: JSON.stringify(event.customData),
      notification_config: JSON.stringify(event.notificationConfig),
    };
  }

  /**
   * Convert database record to TimerEvent
   */
  private recordToEvent(record: EventRecord): TimerEvent {
    return {
      id: record.id,
      pluginId: record.plugin_id,
      name: record.name,
      description: record.description,
      category: record.category as any,
      status: record.status as EventStatus,
      createdAt: new Date(record.created_at),
      scheduledFor: record.scheduled_for ? new Date(record.scheduled_for) : undefined,
      duration: record.duration,
      remainingTime: record.remaining_time,
      startedAt: record.started_at ? new Date(record.started_at) : undefined,
      completedAt: record.completed_at ? new Date(record.completed_at) : undefined,
      recurrence: record.recurrence ? JSON.parse(record.recurrence) : undefined,
      customData: JSON.parse(record.custom_data),
      notificationConfig: JSON.parse(record.notification_config),
    };
  }
}
