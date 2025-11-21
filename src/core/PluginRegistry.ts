/**
 * PluginRegistry - Manages timer event plugins
 * Provides plugin registration, discovery, and lifecycle management
 */

import { TimerPlugin, TimerEvent, ProgressData } from '@types/index';
import { DatabaseService } from '@services/DatabaseService';

export class PluginRegistry {
  private static instance: PluginRegistry;
  private plugins: Map<string, TimerPlugin> = new Map();
  private database: DatabaseService;

  private constructor() {
    this.database = DatabaseService.getInstance();
  }

  public static getInstance(): PluginRegistry {
    if (!PluginRegistry.instance) {
      PluginRegistry.instance = new PluginRegistry();
    }
    return PluginRegistry.instance;
  }

  /**
   * Register a new plugin
   */
  public async registerPlugin(plugin: TimerPlugin): Promise<void> {
    try {
      // Validate plugin
      this.validatePlugin(plugin);

      // Check if plugin already exists
      if (this.plugins.has(plugin.id)) {
        console.warn(`Plugin already registered: ${plugin.id}. Updating...`);
      }

      // Register plugin
      this.plugins.set(plugin.id, plugin);

      // Save plugin configuration to database
      await this.database.savePluginConfig({
        plugin_id: plugin.id,
        settings: JSON.stringify(plugin.defaultSettings),
        enabled: true,
        installed_at: new Date().toISOString(),
      });

      console.log(`Plugin registered: ${plugin.name} (${plugin.id})`);
    } catch (error) {
      console.error('Error registering plugin:', error);
      throw error;
    }
  }

  /**
   * Unregister a plugin
   */
  public async unregisterPlugin(pluginId: string): Promise<void> {
    try {
      const plugin = this.plugins.get(pluginId);
      if (!plugin) {
        throw new Error(`Plugin not found: ${pluginId}`);
      }

      // Remove from registry
      this.plugins.delete(pluginId);

      // Update database
      await this.database.updatePluginConfig(pluginId, { enabled: false });

      console.log(`Plugin unregistered: ${pluginId}`);
    } catch (error) {
      console.error('Error unregistering plugin:', error);
      throw error;
    }
  }

  /**
   * Get a plugin by ID
   */
  public getPlugin(pluginId: string): TimerPlugin | undefined {
    return this.plugins.get(pluginId);
  }

  /**
   * Get all registered plugins
   */
  public getAllPlugins(): TimerPlugin[] {
    return Array.from(this.plugins.values());
  }

  /**
   * Get plugins by category
   */
  public getPluginsByCategory(category: string): TimerPlugin[] {
    return Array.from(this.plugins.values()).filter(plugin => plugin.category === category);
  }

  /**
   * Check if a plugin is registered
   */
  public hasPlugin(pluginId: string): boolean {
    return this.plugins.has(pluginId);
  }

  /**
   * Execute plugin's onCreate hook
   */
  public async executeOnCreate(event: TimerEvent): Promise<void> {
    try {
      const plugin = this.getPlugin(event.pluginId);
      if (!plugin) {
        throw new Error(`Plugin not found: ${event.pluginId}`);
      }

      await plugin.onCreate(event);
      console.log(`Plugin onCreate executed: ${plugin.name}`);
    } catch (error) {
      console.error('Error executing onCreate hook:', error);
      throw error;
    }
  }

  /**
   * Execute plugin's onStart hook
   */
  public async executeOnStart(event: TimerEvent): Promise<void> {
    try {
      const plugin = this.getPlugin(event.pluginId);
      if (!plugin || !plugin.onStart) {
        return;
      }

      await plugin.onStart(event);
      console.log(`Plugin onStart executed: ${plugin.name}`);
    } catch (error) {
      console.error('Error executing onStart hook:', error);
      throw error;
    }
  }

  /**
   * Execute plugin's onTrigger hook
   */
  public async executeOnTrigger(event: TimerEvent): Promise<void> {
    try {
      const plugin = this.getPlugin(event.pluginId);
      if (!plugin) {
        throw new Error(`Plugin not found: ${event.pluginId}`);
      }

      await plugin.onTrigger(event);
      console.log(`Plugin onTrigger executed: ${plugin.name}`);
    } catch (error) {
      console.error('Error executing onTrigger hook:', error);
      throw error;
    }
  }

  /**
   * Execute plugin's onUpdate hook
   */
  public async executeOnUpdate(event: TimerEvent, progress: ProgressData): Promise<void> {
    try {
      const plugin = this.getPlugin(event.pluginId);
      if (!plugin || !plugin.onUpdate) {
        return;
      }

      await plugin.onUpdate(event, progress);
    } catch (error) {
      console.error('Error executing onUpdate hook:', error);
      // Don't throw - updates should be non-critical
    }
  }

  /**
   * Execute plugin's onPause hook
   */
  public async executeOnPause(event: TimerEvent): Promise<void> {
    try {
      const plugin = this.getPlugin(event.pluginId);
      if (!plugin || !plugin.onPause) {
        return;
      }

      await plugin.onPause(event);
      console.log(`Plugin onPause executed: ${plugin.name}`);
    } catch (error) {
      console.error('Error executing onPause hook:', error);
      throw error;
    }
  }

  /**
   * Execute plugin's onResume hook
   */
  public async executeOnResume(event: TimerEvent): Promise<void> {
    try {
      const plugin = this.getPlugin(event.pluginId);
      if (!plugin || !plugin.onResume) {
        return;
      }

      await plugin.onResume(event);
      console.log(`Plugin onResume executed: ${plugin.name}`);
    } catch (error) {
      console.error('Error executing onResume hook:', error);
      throw error;
    }
  }

  /**
   * Execute plugin's onCancel hook
   */
  public async executeOnCancel(event: TimerEvent): Promise<void> {
    try {
      const plugin = this.getPlugin(event.pluginId);
      if (!plugin || !plugin.onCancel) {
        return;
      }

      await plugin.onCancel(event);
      console.log(`Plugin onCancel executed: ${plugin.name}`);
    } catch (error) {
      console.error('Error executing onCancel hook:', error);
      throw error;
    }
  }

  /**
   * Execute plugin's onComplete hook
   */
  public async executeOnComplete(event: TimerEvent): Promise<void> {
    try {
      const plugin = this.getPlugin(event.pluginId);
      if (!plugin || !plugin.onComplete) {
        return;
      }

      await plugin.onComplete(event);
      console.log(`Plugin onComplete executed: ${plugin.name}`);
    } catch (error) {
      console.error('Error executing onComplete hook:', error);
      throw error;
    }
  }

  /**
   * Validate plugin structure
   */
  private validatePlugin(plugin: TimerPlugin): void {
    const requiredFields = ['id', 'name', 'description', 'icon', 'category', 'version', 'onCreate', 'onTrigger'];

    for (const field of requiredFields) {
      if (!(field in plugin)) {
        throw new Error(`Plugin missing required field: ${field}`);
      }
    }

    // Validate ID format
    if (!/^[a-z0-9-]+$/.test(plugin.id)) {
      throw new Error('Plugin ID must contain only lowercase letters, numbers, and hyphens');
    }

    // Validate custom fields
    if (plugin.customFields) {
      for (const field of plugin.customFields) {
        if (!field.name || !field.label || !field.type) {
          throw new Error('Custom field missing required properties (name, label, type)');
        }
      }
    }

    // Validate lifecycle hooks are functions
    if (typeof plugin.onCreate !== 'function') {
      throw new Error('onCreate must be a function');
    }

    if (typeof plugin.onTrigger !== 'function') {
      throw new Error('onTrigger must be a function');
    }
  }

  /**
   * Get plugin statistics
   */
  public async getPluginStats(pluginId: string): Promise<{
    totalEvents: number;
    activeEvents: number;
    completedEvents: number;
    cancelledEvents: number;
  }> {
    try {
      const events = await this.database.getEventsByPlugin(pluginId);

      return {
        totalEvents: events.length,
        activeEvents: events.filter(e => e.status === 'active').length,
        completedEvents: events.filter(e => e.status === 'completed').length,
        cancelledEvents: events.filter(e => e.status === 'cancelled').length,
      };
    } catch (error) {
      console.error('Error getting plugin stats:', error);
      return { totalEvents: 0, activeEvents: 0, completedEvents: 0, cancelledEvents: 0 };
    }
  }

  /**
   * Load all registered plugins from database
   */
  public async loadPlugins(): Promise<void> {
    try {
      const configs = await this.database.getAllPluginConfigs();
      console.log(`Loaded ${configs.length} plugin configurations from database`);

      // Note: Actual plugin implementations need to be registered programmatically
      // This just loads the configs
    } catch (error) {
      console.error('Error loading plugins:', error);
      throw error;
    }
  }

  /**
   * Get plugin count
   */
  public getPluginCount(): number {
    return this.plugins.size;
  }

  /**
   * Clear all plugins (for testing)
   */
  public clearPlugins(): void {
    this.plugins.clear();
  }
}
