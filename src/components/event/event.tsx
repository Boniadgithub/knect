"use client";

import { useState, useEffect } from "react";
import { EventSkeleton } from "./event-skeleton";
import { Calendar, MapPin, Clock, Users, Search, Filter, Plus, X } from "lucide-react";
import { EventForm } from "./event-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

type EventPost = {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  eventDetails?: {
    date?: string;
    location?: string;
    posterUrl?: string;
    time?: string;
    category?: string;
    isOnline?: boolean;
    price?: string;
    attendees?: number;
    maxAttendees?: number;
    tags?: string[];
  };
  author?: { name?: string };
};

export default function EventsPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [showEventForm, setShowEventForm] = useState(false);
  const [events, setEvents] = useState<EventPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Track registered events locally
  const [registeredEvents, setRegisteredEvents] = useState<string[]>([]);
  // Track active event for detailed view modal
  const [selectedEvent, setSelectedEvent] = useState<EventPost | null>(null);

  const fetchEvents = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/posts");
      const data = await res.json();
      if (!Array.isArray(data)) throw new Error(data.error || "Failed to fetch events");
      setEvents(data.filter((post: any) => post.resourceType === "Event"));
    } catch (err: any) {
      setError(err.message || "Failed to fetch events");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  const handleRegisterToggle = (eventId: string, eventTitle: string) => {
    if (registeredEvents.includes(eventId)) {
      setRegisteredEvents(prev => prev.filter(id => id !== eventId));
      toast.info(`Cancelled registration for "${eventTitle}"`);
    } else {
      setRegisteredEvents(prev => [...prev, eventId]);
      toast.success(`Successfully registered for "${eventTitle}"!`);
    }
  };

  // Sort and filter events
  const sortedEvents = [...events].sort((a, b) => {
    const dateA = a.eventDetails?.date ? new Date(a.eventDetails.date).getTime() : 0;
    const dateB = b.eventDetails?.date ? new Date(b.eventDetails.date).getTime() : 0;
    return dateA - dateB;
  });
  
  const filteredEvents = sortedEvents.filter((event) => {
    const title = event.title?.toLowerCase() || "";
    const content = event.content?.toLowerCase() || "";
    const tags = event.eventDetails?.tags || [];
    const category = event.eventDetails?.category?.toLowerCase() || "";
    const location = event.eventDetails?.location?.toLowerCase() || "";
    
    return (
      title.includes(searchQuery.toLowerCase()) ||
      content.includes(searchQuery.toLowerCase()) ||
      category.includes(searchQuery.toLowerCase()) ||
      location.includes(searchQuery.toLowerCase()) ||
      tags.some((tag) => tag.toLowerCase().includes(searchQuery.toLowerCase()))
    );
  });

  return (
    <div className="min-h-screen relative dark:bg-neutral-950">
      {/* Overlay when modal open */}
      {showEventForm && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40"></div>
      )}

      {/* Wrap main content for blur when modal open */}
      <div className={showEventForm ? "blur-sm pointer-events-none select-none" : ""}>
        <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center space-x-3 mb-4">
              <Calendar className="h-8 w-8 text-blue-600" />
              <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">
                Events
              </h1>
            </div>
            <p className="text-gray-600 dark:text-gray-400">
              Discover upcoming events, workshops, and conferences in your area
            </p>
          </div>

          {/* Search bar */}
          <div className="mb-6 flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                type="text"
                placeholder="Search events by title, description, category, tags or location..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Button variant="outline" className="flex items-center space-x-2">
              <Filter className="h-4 w-4" />
              <span>Filter</span>
            </Button>
            <Button
              variant="default"
              className="flex items-center space-x-2"
              onClick={() => setShowEventForm(true)}
              type="button"
            >
              <Plus className="h-4 w-4" />
              <span>Add Event</span>
            </Button>
          </div>

          {/* Event cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6">
            {loading && Array.from({ length: 4 }).map((_, i) => <EventSkeleton key={i} />)}
            {error && <div className="text-red-500">{error}</div>}
            {!loading && !error && filteredEvents.length === 0 && <div>No events found.</div>}
            {filteredEvents.map((event) => {
              const posterUrl = event.eventDetails?.posterUrl || (event as any).imageUrl;
              const isRegistered = registeredEvents.includes(event.id);
              const totalAttendees = (event.eventDetails?.attendees || 0) + (isRegistered ? 1 : 0);

              return (
                <Card
                  key={event.id}
                  className="hover:shadow-lg transition-all border flex flex-col overflow-hidden h-[480px]"
                >
                  {/* Poster image or placeholder */}
                  <div className="h-48 w-full bg-muted flex items-center justify-center overflow-hidden relative">
                    {posterUrl ? (
                      <img
                        src={posterUrl}
                        alt={event.title}
                        className="w-full h-full object-cover"
                        sizes="(max-width: 768px) 100vw, 400px"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-blue-500/10 to-purple-500/10 flex flex-col items-center justify-center">
                        <Calendar className="h-12 w-12 text-blue-500/40 mb-1" />
                        <span className="text-muted-foreground text-xs font-medium">No Poster Image</span>
                      </div>
                    )}
                    {event.eventDetails?.price && (
                      <Badge className="absolute top-3 right-3 bg-background/90 text-foreground backdrop-blur-sm border hover:bg-background/95">
                        {event.eventDetails.price}
                      </Badge>
                    )}
                  </div>
                  
                  <div className="flex-1 flex flex-col p-4">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-2">
                        {event.eventDetails?.category && (
                          <Badge variant="secondary" className="text-[10px] px-2 py-0">
                            {event.eventDetails.category}
                          </Badge>
                        )}
                        {event.eventDetails?.isOnline && (
                          <Badge variant="outline" className="text-[10px] px-2 py-0 border-blue-500/30 text-blue-600 dark:text-blue-400">
                            Online
                          </Badge>
                        )}
                      </div>
                      
                      <CardTitle className="text-lg font-bold line-clamp-1 mb-1">
                        {event.title}
                      </CardTitle>
                      
                      <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                        {event.content}
                      </p>

                      <div className="space-y-1.5 mb-3 text-xs text-muted-foreground">
                        <div className="flex items-center space-x-2">
                          <Calendar className="h-3.5 w-3.5 text-blue-500" />
                          <span>{event.eventDetails?.date ? new Date(event.eventDetails.date).toLocaleDateString() : "Unspecified"}</span>
                          {event.eventDetails?.time && (
                            <>
                              <Clock className="h-3.5 w-3.5 text-blue-500 ml-2" />
                              <span>{event.eventDetails.time}</span>
                            </>
                          )}
                        </div>
                        <div className="flex items-center space-x-2">
                          <MapPin className="h-3.5 w-3.5 text-blue-500" />
                          <span className="truncate">{event.eventDetails?.location || "Unspecified"}</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Users className="h-3.5 w-3.5 text-blue-500" />
                          <span>
                            {totalAttendees} / {event.eventDetails?.maxAttendees ? `${event.eventDetails.maxAttendees} spots` : "Unlimited spots"}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between border-t pt-3 mt-auto">
                      <div className="flex flex-col">
                        <span className="text-[10px] text-muted-foreground">Organized by</span>
                        <span className="text-xs font-semibold text-foreground truncate max-w-[120px]">
                          {event.author?.name || "Unknown"}
                        </span>
                      </div>
                      <div className="flex space-x-2">
                        <Button 
                          size="sm" 
                          variant="outline" 
                          className="h-8 text-xs"
                          onClick={() => setSelectedEvent(event)}
                        >
                          Learn More
                        </Button>
                        <Button 
                          size="sm" 
                          className={`h-8 text-xs ${isRegistered ? "bg-secondary text-secondary-foreground hover:bg-secondary/80" : ""}`}
                          onClick={() => handleRegisterToggle(event.id, event.title)}
                        >
                          {isRegistered ? "Registered" : "Register"}
                        </Button>
                      </div>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </main>
      </div>

      {/* Event Form Modal */}
      {showEventForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="bg-background rounded-xl shadow-2xl p-0 max-w-lg w-full relative max-h-[90vh] flex flex-col border">
            <Button
              size="icon"
              variant="ghost"
              className="absolute top-3 right-3 z-10 rounded-full"
              onClick={() => setShowEventForm(false)}
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </Button>
            <div className="overflow-y-auto p-4 pt-10 flex-1">
              <EventForm
                onSuccess={() => {
                  setShowEventForm(false);
                  fetchEvents(); // Refresh events list
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Learn More Details Modal */}
      {selectedEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setSelectedEvent(null)}></div>
          <div className="bg-background border rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto relative z-10 animate-in fade-in zoom-in-95 duration-200">
            <Button
              size="icon"
              variant="ghost"
              className="absolute top-4 right-4 z-20 rounded-full bg-background/80 backdrop-blur-sm border"
              onClick={() => setSelectedEvent(null)}
              aria-label="Close details"
            >
              <X className="h-4 w-4" />
            </Button>

            {/* Poster Image */}
            <div className="w-full h-64 bg-muted relative overflow-hidden flex items-center justify-center">
              {selectedEvent.eventDetails?.posterUrl || (selectedEvent as any).imageUrl ? (
                <img
                  src={selectedEvent.eventDetails?.posterUrl || (selectedEvent as any).imageUrl}
                  alt={selectedEvent.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-blue-500/20 to-purple-500/20 flex flex-col items-center justify-center">
                  <Calendar className="h-16 w-16 text-blue-500/50 mb-2" />
                  <span className="text-muted-foreground text-sm font-medium">No Poster Available</span>
                </div>
              )}
            </div>

            <div className="p-6">
              {/* Badges */}
              <div className="flex flex-wrap gap-2 mb-4">
                {selectedEvent.eventDetails?.category && (
                  <Badge variant="secondary" className="text-xs px-2.5 py-0.5">
                    {selectedEvent.eventDetails.category}
                  </Badge>
                )}
                {selectedEvent.eventDetails?.isOnline && (
                  <Badge variant="outline" className="text-xs px-2.5 py-0.5 border-blue-500 text-blue-600 dark:text-blue-400">
                    Online
                  </Badge>
                )}
                {selectedEvent.eventDetails?.price && (
                  <Badge variant="outline" className="text-xs px-2.5 py-0.5 bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/20">
                    {selectedEvent.eventDetails.price}
                  </Badge>
                )}
              </div>

              {/* Title & Author */}
              <h2 className="text-2xl font-bold mb-2 text-foreground">{selectedEvent.title}</h2>
              <div className="flex items-center space-x-2 mb-6">
                <div className="text-sm text-muted-foreground">
                  Organized by <span className="font-medium text-foreground">{selectedEvent.author?.name || "Unknown"}</span>
                </div>
                <span className="text-muted-foreground">•</span>
                <div className="text-xs text-muted-foreground">
                  Published: {new Date(selectedEvent.createdAt).toLocaleDateString()}
                </div>
              </div>

              {/* Description */}
              <div className="prose prose-sm dark:prose-invert max-w-none mb-6">
                <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-2">About Event</h3>
                <p className="text-foreground/90 whitespace-pre-line leading-relaxed">{selectedEvent.content}</p>
              </div>

              {/* Event Details Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-b py-4 mb-6">
                <div className="flex items-start space-x-3 text-sm">
                  <Calendar className="h-5 w-5 text-blue-500 mt-0.5" />
                  <div>
                    <span className="font-medium block">Date</span>
                    <span className="text-muted-foreground">
                      {selectedEvent.eventDetails?.date ? new Date(selectedEvent.eventDetails.date).toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }) : "Unspecified"}
                    </span>
                  </div>
                </div>

                <div className="flex items-start space-x-3 text-sm">
                  <Clock className="h-5 w-5 text-blue-500 mt-0.5" />
                  <div>
                    <span className="font-medium block">Time</span>
                    <span className="text-muted-foreground">{selectedEvent.eventDetails?.time || "Unspecified"}</span>
                  </div>
                </div>

                <div className="flex items-start space-x-3 text-sm">
                  <MapPin className="h-5 w-5 text-blue-500 mt-0.5" />
                  <div>
                    <span className="font-medium block">Location</span>
                    <span className="text-muted-foreground">{selectedEvent.eventDetails?.location || "Unspecified"}</span>
                  </div>
                </div>

                <div className="flex items-start space-x-3 text-sm">
                  <Users className="h-5 w-5 text-blue-500 mt-0.5" />
                  <div>
                    <span className="font-medium block">Capacity</span>
                    <span className="text-muted-foreground">
                      {(selectedEvent.eventDetails?.attendees || 0) + (registeredEvents.includes(selectedEvent.id) ? 1 : 0)} / {selectedEvent.eventDetails?.maxAttendees ? `${selectedEvent.eventDetails.maxAttendees} spots` : "Unlimited spots"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Tags */}
              {selectedEvent.eventDetails?.tags && selectedEvent.eventDetails.tags.length > 0 && (
                <div className="mb-6">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Tags</h4>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedEvent.eventDetails.tags.map((tag) => (
                      <Badge key={tag} variant="outline" className="text-xs bg-muted/40">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {/* Footer Actions */}
              <div className="flex justify-end gap-3 mt-4">
                <Button variant="outline" onClick={() => setSelectedEvent(null)}>
                  Close
                </Button>
                <Button 
                  onClick={() => {
                    handleRegisterToggle(selectedEvent.id, selectedEvent.title);
                  }}
                  className={registeredEvents.includes(selectedEvent.id) ? "bg-secondary text-secondary-foreground hover:bg-secondary/80" : ""}
                >
                  {registeredEvents.includes(selectedEvent.id) ? "Cancel Registration" : "Register Now"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
